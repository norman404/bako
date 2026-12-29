import { and, asc, desc, eq, gte, inArray, isNotNull, isNull, sql, type SQL } from "drizzle-orm";

import { db, withTransaction, type DatabaseClient } from "@/db/client";
import {
  featureFlags,
  orderChanges,
  orderItemModifiers,
  orderItems,
  orderPromotions,
  orders,
  payments,
  products,
  shifts,
  type OrderChangeRow,
  type OrderItemInsert,
  type OrderItemModifierInsert,
} from "@/db/schema";
import { validatePromotionEvidence } from "@/modules/checkout";
import { ORDER_CHANNEL } from "@/modules/order";

import { ShiftPersistenceError } from "./errors";
import { describeModifiers } from "./lib/describe-modifiers";
import { diffOrderItems, MIN_CHANGE_REASON_LENGTH, type OrderChange, type OrderChangeLine } from "./order-changes";
import type { ReopenableSale, UpdateOrderInput, UpdateOrderPaymentInput } from "./order-management";
import { sumPayments } from "./order-settlement";

export interface ReopenGuard {
  seenChanges: number;
}

function rowToOrderChange(row: OrderChangeRow): OrderChange {
  return {
    id: row.id,
    addedItems: row.addedItems,
    removedItems: row.removedItems,
    totalBefore: row.totalBefore,
    totalAfter: row.totalAfter,
    cashChange: row.cashChange,
    cardChange: row.cardChange,
    reason: row.reason,
    createdAt: row.createdAt,
  };
}

export async function loadOrderChanges(
  client: DatabaseClient,
  orderIds: string[],
): Promise<Map<string, OrderChange[]>> {
  const changesByOrder = new Map<string, OrderChange[]>();
  if (orderIds.length === 0) return changesByOrder;

  const rows = await client
    .select()
    .from(orderChanges)
    .where(inArray(orderChanges.orderId, orderIds))
    .orderBy(asc(orderChanges.createdAt));
  for (const row of rows) {
    changesByOrder.set(row.orderId, [...(changesByOrder.get(row.orderId) ?? []), rowToOrderChange(row)]);
  }
  return changesByOrder;
}

async function findReopenableCondition(tx: DatabaseClient, now: Date): Promise<SQL | null> {
  const [shiftFlag] = await tx.select().from(featureFlags).where(eq(featureFlags.key, "shift_management_enabled"));
  if (shiftFlag?.value !== "true") {
    return gte(orders.confirmedAt, new Date(now.getFullYear(), now.getMonth(), now.getDate()));
  }

  const [activeShift] = await tx.select().from(shifts).where(eq(shifts.status, "active")).limit(1);
  return activeShift ? eq(orders.financialShiftId, activeShift.id) : null;
}

export async function listReopenableSales(now: Date): Promise<ReopenableSale[]> {
  return withTransaction(async (tx) => {
    const reopenable = await findReopenableCondition(tx, now);
    if (!reopenable) return [];

    const rows = await tx
      .select({
        id: orders.id,
        ticketNumber: orders.ticketNumber,
        orderName: orders.orderName,
        createdAt: orders.createdAt,
        total: orders.total,
        changeCount: sql<number>`count(${orderChanges.id})`,
      })
      .from(orders)
      .leftJoin(orderChanges, eq(orderChanges.orderId, orders.id))
      .where(
        and(
          reopenable,
          eq(orders.channel, ORDER_CHANNEL.LOCAL),
          isNotNull(orders.confirmedAt),
          isNull(orders.voidedAt),
        ),
      )
      .groupBy(orders.id)
      .orderBy(desc(orders.ticketNumber));

    return rows.map((row) => ({
      id: row.id,
      ticketNumber: row.ticketNumber,
      orderName: row.orderName,
      createdAt: row.createdAt,
      total: row.total,
      isModified: row.changeCount > 0,
    }));
  });
}

function findPaymentProblem(paymentInputs: UpdateOrderPaymentInput[], total: number): ShiftPersistenceError | null {
  const invalid = new ShiftPersistenceError("invalidOrderPayment");
  if (paymentInputs.length === 0) return invalid;

  const methods = new Set<string>();
  let appliedTotal = 0;

  for (const payment of paymentInputs) {
    const method = payment.method.trim().toLowerCase();
    if ((method !== "cash" && method !== "card") || methods.has(method)) return invalid;
    methods.add(method);

    if (!Number.isInteger(payment.amount) || payment.amount < 0) return invalid;
    if (paymentInputs.length > 1 && payment.amount === 0) return invalid;

    if (method === "cash") {
      const { cashReceived } = payment;
      if (cashReceived === null || !Number.isInteger(cashReceived) || cashReceived < payment.amount) return invalid;
      if (paymentInputs.length > 1 && cashReceived !== payment.amount) return invalid;
    } else if (payment.cashReceived !== null) {
      return invalid;
    }

    appliedTotal += payment.amount;
  }

  return appliedTotal === total ? null : invalid;
}

async function assertReopenable(
  tx: DatabaseClient,
  orderId: string,
  guard: ReopenGuard,
  isRefund: boolean,
  reason: string | null,
): Promise<void> {
  const reopenable = await findReopenableCondition(tx, new Date());
  const [open] = reopenable
    ? await tx.select({ id: orders.id }).from(orders).where(and(eq(orders.id, orderId), reopenable))
    : [];
  if (!open) throw new ShiftPersistenceError("saleNotReopenable");

  const changes = await loadOrderChanges(tx, [orderId]);
  if ((changes.get(orderId) ?? []).length !== guard.seenChanges) {
    throw new ShiftPersistenceError("orderChangedElsewhere");
  }

  if (isRefund && (reason ?? "").length < MIN_CHANGE_REASON_LENGTH) {
    throw new ShiftPersistenceError("changeReasonRequired");
  }
}

async function loadChangeLines(tx: DatabaseClient, orderId: string): Promise<OrderChangeLine[]> {
  const itemRows = await tx
    .select({
      id: orderItems.id,
      productId: orderItems.productId,
      name: products.name,
      quantity: orderItems.quantity,
      unitPrice: orderItems.unitPrice,
    })
    .from(orderItems)
    .innerJoin(products, eq(products.id, orderItems.productId))
    .where(and(eq(orderItems.orderId, orderId), isNull(orderItems.parentOrderItemId)));
  if (itemRows.length === 0) return [];

  const modifierRows = await tx
    .select()
    .from(orderItemModifiers)
    .where(inArray(orderItemModifiers.orderItemId, itemRows.map((row) => row.id)));

  return itemRows.map((row) => ({
    productId: row.productId,
    name: row.name,
    quantity: row.quantity,
    unitPrice: row.unitPrice,
    modifiers: describeModifiers(modifierRows.filter((modifier) => modifier.orderItemId === row.id)),
  }));
}

async function removeOrderContents(tx: DatabaseClient, orderId: string): Promise<void> {
  const itemRows = await tx.select({ id: orderItems.id }).from(orderItems).where(eq(orderItems.orderId, orderId));
  const itemIds = itemRows.map((row) => row.id);
  if (itemIds.length > 0) {
    await tx.delete(orderItemModifiers).where(inArray(orderItemModifiers.orderItemId, itemIds));
    await tx.delete(orderItems).where(inArray(orderItems.id, itemIds));
  }
  await tx.delete(orderPromotions).where(eq(orderPromotions.orderId, orderId));
  await tx.delete(payments).where(eq(payments.orderId, orderId));
}

async function insertOrderContents(
  tx: DatabaseClient,
  orderId: string,
  input: UpdateOrderInput,
  now: Date,
): Promise<void> {
  const promotionRows = input.promotions.map((promotion) => ({
    ref: promotion.ref,
    values: {
      id: crypto.randomUUID(),
      orderId,
      promotionId: promotion.promotionId,
      kind: promotion.kind,
      nameSnapshot: promotion.name,
      ruleSnapshot: promotion.ruleSnapshot,
      discountAmount: promotion.discountAmount,
      createdAt: now,
    },
  }));
  const promotionIdByRef = new Map(promotionRows.map((row) => [row.ref, row.values.id]));

  const itemRows: OrderItemInsert[] = [];
  const childRows: OrderItemInsert[] = [];
  const modifierRows: OrderItemModifierInsert[] = [];
  for (const item of input.items) {
    const id = crypto.randomUUID();
    const createdAt = item.createdAt ?? now;
    itemRows.push({
      id,
      orderId,
      productId: item.productId,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      unitCost: item.unitCost,
      discountAmount: item.discountAmount,
      orderPromotionId: item.promotionRef === null ? null : (promotionIdByRef.get(item.promotionRef) ?? null),
      createdAt,
    });
    for (const child of item.children) {
      childRows.push({
        id: crypto.randomUUID(),
        orderId,
        productId: child.productId,
        quantity: child.quantity,
        unitPrice: 0,
        unitCost: 0,
        parentOrderItemId: id,
        createdAt,
      });
    }
    for (const modifier of item.modifiers) {
      modifierRows.push({
        id: crypto.randomUUID(),
        orderItemId: id,
        groupId: modifier.groupId,
        groupName: modifier.groupName,
        optionId: modifier.optionId,
        optionName: modifier.optionName ?? "",
        priceDelta: modifier.priceDelta,
        textValue: modifier.textValue,
        createdAt,
      });
    }
  }

  if (promotionRows.length > 0) await tx.insert(orderPromotions).values(promotionRows.map((row) => row.values));
  await tx.insert(orderItems).values(itemRows);
  if (childRows.length > 0) await tx.insert(orderItems).values(childRows);
  if (modifierRows.length > 0) await tx.insert(orderItemModifiers).values(modifierRows);
  await tx.insert(payments).values(
    input.payments.map((payment) => ({
      id: crypto.randomUUID(),
      orderId,
      method: payment.method.trim().toLowerCase(),
      amount: payment.amount,
      cashReceived: payment.cashReceived,
      createdAt: now,
    })),
  );
}

export async function saveOrderChange(orderId: string, input: UpdateOrderInput, guard?: ReopenGuard): Promise<void> {
  const totalAfter = input.items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity - item.discountAmount,
    0,
  );
  const reason = input.reason?.trim() || null;

  await withTransaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).limit(1);
    if (!order) throw new ShiftPersistenceError("orderNotFound", { orderId });
    if (order.voidedAt !== null) throw new ShiftPersistenceError("orderAlreadyVoided", { orderId });
    if (order.channel !== ORDER_CHANNEL.LOCAL) throw new ShiftPersistenceError("deliveryEditNotAllowed");
    if (guard) await assertReopenable(tx, orderId, guard, totalAfter < order.total, reason);

    if (input.items.length === 0) throw new ShiftPersistenceError("emptyOrder");
    const evidenceError = validatePromotionEvidence(input.items, input.promotions);
    if (evidenceError) throw new ShiftPersistenceError("invalidOrderPromotion", { cause: evidenceError.code });
    const paymentProblem = findPaymentProblem(input.payments, totalAfter);
    if (paymentProblem) throw paymentProblem;

    const now = new Date();
    const linesBefore = await loadChangeLines(tx, orderId);
    const paymentsBefore = await tx.select().from(payments).where(eq(payments.orderId, orderId));

    await removeOrderContents(tx, orderId);
    await insertOrderContents(tx, orderId, input, now);
    await tx.update(orders).set({ total: totalAfter }).where(eq(orders.id, orderId));

    const paymentsAfter = await tx.select().from(payments).where(eq(payments.orderId, orderId));
    const { addedItems, removedItems } = diffOrderItems(linesBefore, await loadChangeLines(tx, orderId));
    const cashChange = sumPayments(paymentsAfter, "cash") - sumPayments(paymentsBefore, "cash");
    const cardChange = sumPayments(paymentsAfter, "card") - sumPayments(paymentsBefore, "card");
    const hasChanged = [addedItems.length, removedItems.length, cashChange, cardChange].some((value) => value !== 0);
    if (!hasChanged) return;

    await tx.insert(orderChanges).values({
      id: crypto.randomUUID(),
      orderId,
      addedItems,
      removedItems,
      totalBefore: order.total,
      totalAfter,
      cashChange,
      cardChange,
      reason,
      createdAt: now,
    });
  });
}

export function findOrderChanges(orderId: string): Promise<OrderChange[]> {
  return loadOrderChanges(db, [orderId]).then((changes) => changes.get(orderId) ?? []);
}
