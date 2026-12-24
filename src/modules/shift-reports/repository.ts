import { and, asc, desc, eq, inArray, isNull, lte, ne, or, sql } from "drizzle-orm";
import { ResultAsync } from "neverthrow";

import { db, withTransaction, type DatabaseClient } from "@/db/client";
import {
  categories,
  cashMovements,
  orderItems,
  orderItemModifiers,
  orderPromotions,
  orders,
  payments,
  products,
  shifts,
  type CashMovementRow,
  type PaymentRow,
  type ShiftRow,
} from "@/db/schema";
import { validatePromotionEvidence } from "@/modules/checkout";
import { isOrderChannel, ORDER_CHANNEL } from "@/modules/order";
import { projectShiftOrder, summarizeShiftOrders } from "./shift-accounting";
import { ShiftPersistenceError } from "./errors";
import { aggregateCategorySales } from "./lib/category-sales";
import { aggregatePromotions } from "./lib/promotion-summary";
import type { ShiftRepository } from "./ports";
import type {
  CashMovement,
  CashMovementInput,
  CashMovementType,
  Shift,
  ShiftHistoryItem,
  ShiftReport,
  ShiftReportOrder,
  ShiftReportPayment,
  UpdateCashMovementInput,
} from "./shift";
import type {
  OrderDetail,
  OrderDetailItem,
  OrderDetailItemModifier,
  OrderDetailPayment,
  UpdateOrderInput,
  UpdateOrderPaymentInput,
} from "./order-management";

function wrapDbError(context: string) {
  return (cause: unknown) => {
    if (cause instanceof ShiftPersistenceError) {
      return cause;
    }
    return new ShiftPersistenceError("dbError", { context, cause: String(cause) }, `${context}: ${String(cause)}`);
  };
}

function rowToShift(row: ShiftRow): Shift {
  return {
    id: row.id,
    openedAt: row.openedAt,
    closedAt: row.closedAt ?? null,
    status: row.status as Shift["status"],
    openingCash: row.openingCash ?? 0,
    countedCash: row.countedCash ?? null,
    cashDifference: row.cashDifference ?? null,
  };
}

function rowToCashMovement(row: CashMovementRow): CashMovement {
  return {
    id: row.id,
    shiftId: row.shiftId,
    type: row.type as CashMovementType,
    amount: row.amount,
    reason: row.reason,
    createdAt: row.createdAt,
  };
}

function rowToOrderPayment(row: PaymentRow): OrderDetailPayment {
  return {
    id: row.id,
    method: row.method,
    amount: row.amount,
    cashReceived: row.cashReceived ?? null,
    createdAt: row.createdAt,
  };
}

function rowToReportPayment(row: PaymentRow): ShiftReportPayment {
  return {
    method: row.method,
    amount: row.amount,
    cashReceived: row.cashReceived ?? null,
  };
}

function groupPaymentsByOrder(rows: PaymentRow[]): Map<string, PaymentRow[]> {
  return rows.reduce((grouped, row) => {
    const orderPayments = grouped.get(row.orderId) ?? [];
    orderPayments.push(row);
    grouped.set(row.orderId, orderPayments);
    return grouped;
  }, new Map<string, PaymentRow[]>());
}

function validateUpdatePayments(
  paymentInputs: UpdateOrderPaymentInput[],
  total: number,
): ShiftPersistenceError | null {
  if (paymentInputs.length === 0) {
    return new ShiftPersistenceError("invalidOrderPayment");
  }

  const methods = new Set<string>();
  let appliedTotal = 0;

  for (const payment of paymentInputs) {
    const method = payment.method.trim().toLowerCase();
    if (method !== "cash" && method !== "card") {
      return new ShiftPersistenceError("invalidOrderPayment");
    }

    if (methods.has(method)) {
      return new ShiftPersistenceError("invalidOrderPayment");
    }
    methods.add(method);

    if (!Number.isInteger(payment.amount) || payment.amount < 0) {
      return new ShiftPersistenceError("invalidOrderPayment");
    }

    if (paymentInputs.length > 1 && payment.amount === 0) {
      return new ShiftPersistenceError("invalidOrderPayment");
    }

    if (method === "cash") {
      if (
        payment.cashReceived === null ||
        !Number.isInteger(payment.cashReceived) ||
        payment.cashReceived < payment.amount
      ) {
        return new ShiftPersistenceError("invalidOrderPayment");
      }

      if (paymentInputs.length > 1 && payment.cashReceived !== payment.amount) {
        return new ShiftPersistenceError("invalidOrderPayment");
      }
    } else if (payment.cashReceived !== null) {
      return new ShiftPersistenceError("invalidOrderPayment");
    }

    appliedTotal += payment.amount;
  }

  return appliedTotal === total ? null : new ShiftPersistenceError("invalidOrderPayment");
}

async function queryOrderDetail(orderId: string): Promise<OrderDetail> {
  const orderRows = await db
    .select({
      id: orders.id,
      orderName: orders.orderName,
      channel: orders.channel,
      deliveryReference: orders.deliveryReference,
      confirmedAt: orders.confirmedAt,
      ticketNumber: orders.ticketNumber,
      createdAt: orders.createdAt,
      total: orders.total,
      voidedAt: orders.voidedAt,
    })
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  const orderRow = orderRows[0];
  if (!orderRow) {
    throw new ShiftPersistenceError("orderNotFound", { orderId });
  }

  const paymentRows = await db
    .select()
    .from(payments)
    .where(eq(payments.orderId, orderId))
    .orderBy(asc(payments.createdAt));

  const allItemRows = await db
    .select({
      id: orderItems.id,
      productId: orderItems.productId,
      productName: products.name,
      categoryId: products.categoryId,
      quantity: orderItems.quantity,
      unitPrice: orderItems.unitPrice,
      unitCost: orderItems.unitCost,
      discountAmount: orderItems.discountAmount,
      orderPromotionId: orderItems.orderPromotionId,
      parentOrderItemId: orderItems.parentOrderItemId,
    })
    .from(orderItems)
    .leftJoin(products, eq(products.id, orderItems.productId))
    .where(eq(orderItems.orderId, orderId));
  const itemRows = allItemRows.filter((row) => row.parentOrderItemId === null);

  const promotionRows = await db
    .select()
    .from(orderPromotions)
    .where(eq(orderPromotions.orderId, orderId))
    .orderBy(asc(orderPromotions.createdAt));
  const promotionNameById = new Map(promotionRows.map((row) => [row.id, row.nameSnapshot]));

  const itemIds = itemRows.map((r) => r.id);
  const modifierRows =
    itemIds.length === 0
      ? []
      : await db
          .select({
            itemId: orderItemModifiers.orderItemId,
            groupId: orderItemModifiers.groupId,
            groupName: orderItemModifiers.groupName,
            optionId: orderItemModifiers.optionId,
            optionName: orderItemModifiers.optionName,
            textValue: orderItemModifiers.textValue,
            priceDelta: orderItemModifiers.priceDelta,
          })
          .from(orderItemModifiers)
          .where(inArray(orderItemModifiers.orderItemId, itemIds));

  const modifiersByItem = new Map<string, OrderDetailItemModifier[]>();
  for (const mod of modifierRows) {
    const list = modifiersByItem.get(mod.itemId) ?? [];
    list.push({
      groupId: mod.groupId,
      groupName: mod.groupName,
      optionId: mod.optionId,
      optionName: mod.optionName,
      textValue: mod.textValue,
      priceDelta: mod.priceDelta,
    });
    modifiersByItem.set(mod.itemId, list);
  }

  const items: OrderDetailItem[] = itemRows.map((item) => ({
    id: item.id,
    productId: item.productId,
    productName: item.productName ?? "",
    categoryId: item.categoryId ?? null,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    unitCost: item.unitCost,
    discountAmount: item.discountAmount,
    orderPromotionId: item.orderPromotionId,
    promotionName: item.orderPromotionId ? (promotionNameById.get(item.orderPromotionId) ?? null) : null,
    modifiers: modifiersByItem.get(item.id) ?? [],
    children: allItemRows
      .filter((child) => child.parentOrderItemId === item.id)
      .map((child) => ({
        productId: child.productId,
        productName: child.productName ?? "",
        categoryId: child.categoryId ?? null,
        quantity: child.quantity,
      })),
  }));

  if (!isOrderChannel(orderRow.channel)) throw new ShiftPersistenceError("deliveryRequired");
  return {
    id: orderRow.id,
    channel: orderRow.channel,
    deliveryReference: orderRow.deliveryReference,
    confirmedAt: orderRow.confirmedAt,
    orderName: orderRow.orderName ?? null,
    ticketNumber: orderRow.ticketNumber,
    createdAt: orderRow.createdAt,
    total: orderRow.total,
    payments: paymentRows.map(rowToOrderPayment),
    items,
    promotions: promotionRows.map((row) => ({
      id: row.id,
      promotionId: row.promotionId,
      kind: row.kind,
      name: row.nameSnapshot,
      ruleSnapshot: row.ruleSnapshot,
      discountAmount: row.discountAmount,
    })),
    isVoided: orderRow.voidedAt !== null,
    voidedAt: orderRow.voidedAt ?? null,
  };
}

async function queryShiftReport(tx: DatabaseClient, shiftId: string, now: Date): Promise<ShiftReport> {
  const shiftRows = await tx.select().from(shifts).where(eq(shifts.id, shiftId)).limit(1);
  const shift = shiftRows[0];
  if (!shift) {
    throw new ShiftPersistenceError("shiftNotFound", { shiftId });
  }

  const cutoff = shift.closedAt ?? now;

  const orderRows = await tx
    .select({
      orderId: orders.id,
      orderName: orders.orderName,
      channel: orders.channel,
      deliveryReference: orders.deliveryReference,
      confirmedAt: orders.confirmedAt,
      shiftId: orders.shiftId,
      financialShiftId: orders.financialShiftId,
      ticketNumber: orders.ticketNumber,
      orderTotal: orders.total,
      createdAt: orders.createdAt,
      voidedAt: orders.voidedAt,
    })
    .from(orders)
    .where(and(lte(orders.createdAt, cutoff), or(
      eq(orders.financialShiftId, shiftId),
      eq(orders.shiftId, shiftId),
      shift.closedAt
        ? inArray(orders.id, shift.deliveryPendingIds ?? [])
        : and(ne(orders.channel, ORDER_CHANNEL.LOCAL), isNull(orders.confirmedAt), isNull(orders.voidedAt)),
    )))
    .orderBy(asc(orders.createdAt));

  const orderIds = orderRows.map((row) => row.orderId);
  const paymentRows =
    orderIds.length === 0
      ? []
      : await tx.select().from(payments).where(inArray(payments.orderId, orderIds));
  const paymentsByOrder = groupPaymentsByOrder(paymentRows);

  const itemRows =
    orderIds.length === 0
      ? []
      : await tx
          .select({
            orderId: orderItems.orderId,
            productId: orderItems.productId,
            productName: sql<string | null>`${products.name}`.as("product_name"),
            categoryId: products.categoryId,
            categoryName: sql<string | null>`${categories.name}`.as("category_name"),
            quantity: orderItems.quantity,
            unitPrice: orderItems.unitPrice,
            discountAmount: orderItems.discountAmount,
          })
          .from(orderItems)
          .leftJoin(products, eq(products.id, orderItems.productId))
          .leftJoin(categories, eq(categories.id, products.categoryId))
          // Composite children carry no money and would count the bundle twice.
          .where(and(inArray(orderItems.orderId, orderIds), isNull(orderItems.parentOrderItemId)));
  const promotionRows =
    orderIds.length === 0
      ? []
      : await tx
          .select({
            orderId: orderPromotions.orderId,
            promotionId: orderPromotions.promotionId,
            kind: orderPromotions.kind,
            name: orderPromotions.nameSnapshot,
            discountAmount: orderPromotions.discountAmount,
          })
          .from(orderPromotions)
          .where(inArray(orderPromotions.orderId, orderIds));

  const itemsByOrder = new Map<string, typeof itemRows>();
  for (const item of itemRows) {
    const list = itemsByOrder.get(item.orderId) ?? [];
    list.push(item);
    itemsByOrder.set(item.orderId, list);
  }

  const reportOrders: ShiftReportOrder[] = [];

  for (const orderRow of orderRows) {
    const projection = projectShiftOrder({ ...orderRow, id: orderRow.orderId, total: orderRow.orderTotal }, shift, now);
    if (!projection) continue;
    if (!isOrderChannel(orderRow.channel)) throw new ShiftPersistenceError("deliveryRequired");
    const { isVoided, isPending, canModify } = projection;
    const orderItemsList = itemsByOrder.get(orderRow.orderId) ?? [];
    const orderPayments = projection.includePayments ? paymentsByOrder.get(orderRow.orderId) ?? [] : [];
    const itemCount = orderItemsList.reduce((sum, item) => sum + item.quantity, 0);


    reportOrders.push({
      orderId: orderRow.orderId,
      channel: orderRow.channel,
      deliveryReference: orderRow.deliveryReference,
      isPending,
      canModify,
      orderName: orderRow.orderName ?? null,
      ticketNumber: orderRow.ticketNumber,
      createdAt: orderRow.createdAt,
      total: projection.total,
      payments: orderPayments.map(rowToReportPayment),
      itemCount,
      items: orderItemsList.map((item) => ({
        productId: item.productId,
        productName: item.productName ?? "",
        categoryId: item.categoryId ?? null,
        categoryName: item.categoryName ?? null,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        discountAmount: item.discountAmount,
      })),
      isVoided,
    });
  }

  const totals = summarizeShiftOrders(reportOrders);
  const movementRows = await tx.select().from(cashMovements).where(eq(cashMovements.shiftId, shiftId));
  const cashMovementsIn = movementRows
    .filter((m) => m.type === "income")
    .reduce((sum, m) => sum + m.amount, 0);
  const cashMovementsOut = movementRows
    .filter((m) => m.type === "expense")
    .reduce((sum, m) => sum + m.amount, 0);
  const openingCash = shift.openingCash ?? 0;
  const expectedCash = openingCash + totals.cashTotal + cashMovementsIn - cashMovementsOut;
  const countedCash = shift.countedCash ?? null;
  const cashDifference = shift.cashDifference ?? null;

  return {
    shiftId: shift.id,
    openedAt: shift.openedAt,
    closedAt: shift.closedAt ?? null,
    ...totals,
    orders: reportOrders,
    salesByCategory: aggregateCategorySales(reportOrders),
    promotions: aggregatePromotions(promotionRows, reportOrders),
    openingCash,
    cashMovementsIn,
    cashMovementsOut,
    expectedCash,
    countedCash,
    cashDifference,
    cashMovements: movementRows.map(rowToCashMovement),
  };
}

export const shiftDrizzleRepository: ShiftRepository = {
  openShift(openingCash: number): ResultAsync<Shift, ShiftPersistenceError> {
    return ResultAsync.fromPromise(
      (async () => {
        const activeRows = await db.select().from(shifts).where(eq(shifts.status, "active")).limit(1);
        if (activeRows.length > 0) {
          throw new ShiftPersistenceError("shiftAlreadyActive");
        }

        const now = new Date();
        const id = crypto.randomUUID();
        const [created] = await db
          .insert(shifts)
          .values({ id, openedAt: now, status: "active", closedAt: null, openingCash })
          .returning();

        if (!created) {
          throw new ShiftPersistenceError("dbError", { context: "Failed to create shift" });
        }

        return rowToShift(created);
      })(),
      wrapDbError("Failed to open shift"),
    );
  },

  closeShift(shiftId: string, countedCash: number): ResultAsync<Shift, ShiftPersistenceError> {
    return ResultAsync.fromPromise(
      withTransaction(async (tx) => {
        const [shift] = await tx.select().from(shifts).where(eq(shifts.id, shiftId));
        if (!shift) throw new ShiftPersistenceError("shiftNotFound");
        if (shift.status !== "active") throw new ShiftPersistenceError("closedShift");
        const now = new Date();
        const report = await queryShiftReport(tx, shiftId, now);
        const [updated] = await tx.update(shifts).set({
          closedAt: now,
          status: "closed",
          countedCash,
          cashDifference: countedCash - report.expectedCash,
          deliveryPendingIds: report.orders.filter((order) => order.isPending).map((order) => order.orderId),
        }).where(eq(shifts.id, shiftId)).returning();
        if (!updated) throw new ShiftPersistenceError("shiftNotFound");
        return rowToShift(updated);
      }),
      wrapDbError("Failed to close shift"),
    );
  },

  getActive(): ResultAsync<Shift | null, ShiftPersistenceError> {
    return ResultAsync.fromPromise(
      (async () => {
        const rows = await db.select().from(shifts).where(eq(shifts.status, "active")).limit(1);
        const row = rows[0];
        return row ? rowToShift(row) : null;
      })(),
      wrapDbError("Failed to get active shift"),
    );
  },

  listHistory(): ResultAsync<ShiftHistoryItem[], ShiftPersistenceError> {
    return ResultAsync.fromPromise(
      (async () => {
        const shiftRows = await db.select().from(shifts).orderBy(desc(shifts.openedAt));
        const orderRows = await db.select().from(orders);

        const shiftsById = new Map(shiftRows.map((shift) => [shift.id, shift]));
        const ordersByShift = new Map<string, typeof orderRows>();
        const now = new Date();
        for (const order of orderRows) {
          if (!order.financialShiftId) continue;
          const shift = shiftsById.get(order.financialShiftId);
          if (!shift || !projectShiftOrder(order, shift, now)?.countsAsSale) continue;
          const grouped = ordersByShift.get(shift.id) ?? [];
          grouped.push(order);
          ordersByShift.set(shift.id, grouped);
        }

        return shiftRows.map((shift) => {
          const shiftOrders = ordersByShift.get(shift.id) ?? [];
          return {
            shiftId: shift.id,
            openedAt: shift.openedAt,
            closedAt: shift.closedAt ?? null,
            totalOrders: shiftOrders.length,
            totalSales: shiftOrders.reduce((sum, o) => sum + o.total, 0),
            openingCash: shift.openingCash ?? 0,
            cashDifference: shift.cashDifference ?? null,
          };
        });
      })(),
      wrapDbError("Failed to list shift history"),
    );
  },

  getReport(shiftId: string): ResultAsync<ShiftReport, ShiftPersistenceError> {
    return ResultAsync.fromPromise(
      withTransaction((tx) => queryShiftReport(tx, shiftId, new Date())),
      wrapDbError("Failed to get shift report"),
    );
  },

  getOrderDetail(orderId: string): ResultAsync<OrderDetail, ShiftPersistenceError> {
    return ResultAsync.fromPromise(
      queryOrderDetail(orderId),
      wrapDbError("Failed to get order detail"),
    );
  },

  voidOrder(orderId: string): ResultAsync<void, ShiftPersistenceError> {
    return ResultAsync.fromPromise(
      withTransaction(async (tx) => {
        const existing = await tx
          .select({ id: orders.id, channel: orders.channel, confirmedAt: orders.confirmedAt, financialShiftId: orders.financialShiftId, voidedAt: orders.voidedAt })
          .from(orders)
          .where(eq(orders.id, orderId))
          .limit(1);

        const order = existing[0];
        if (!order) {
          throw new ShiftPersistenceError("orderNotFound", { orderId });
        }

        if (order.voidedAt !== null) {
          throw new ShiftPersistenceError("orderAlreadyVoided", { orderId });
        }

        if (order.channel !== ORDER_CHANNEL.LOCAL && order.confirmedAt !== null && order.financialShiftId) {
          const [shift] = await tx.select().from(shifts).where(eq(shifts.id, order.financialShiftId));
          if (!shift || shift.status !== "active") throw new ShiftPersistenceError("closedShift");
        }
        const now = new Date();
        await tx.update(orders).set({ voidedAt: now }).where(eq(orders.id, orderId));
      }),
      wrapDbError("Failed to void order"),
    );
  },

  updateOrder(
    orderId: string,
    input: UpdateOrderInput,
  ): ResultAsync<OrderDetail, ShiftPersistenceError> {
    return ResultAsync.fromPromise(
      (async () => {
        const existing = await db
          .select({ id: orders.id, channel: orders.channel, confirmedAt: orders.confirmedAt, financialShiftId: orders.financialShiftId, voidedAt: orders.voidedAt })
          .from(orders)
          .where(eq(orders.id, orderId))
          .limit(1);

        const order = existing[0];
        if (!order) {
          throw new ShiftPersistenceError("orderNotFound", { orderId });
        }

        if (order.voidedAt !== null) {
          throw new ShiftPersistenceError("orderAlreadyVoided", { orderId });
        }

        if (order.channel !== ORDER_CHANNEL.LOCAL) throw new ShiftPersistenceError("deliveryEditNotAllowed");

        const evidenceError = validatePromotionEvidence(input.items, input.promotions);
        if (evidenceError) {
          throw new ShiftPersistenceError("invalidOrderPromotion", { cause: evidenceError.code });
        }

        const newTotal = input.items.reduce(
          (sum, item) => sum + item.unitPrice * item.quantity - item.discountAmount,
          0,
        );
        const paymentError = validateUpdatePayments(input.payments, newTotal);
        if (paymentError) {
          throw paymentError;
        }

        const normalizedPayments = input.payments.map((payment) => ({
          id: crypto.randomUUID(),
          orderId,
          method: payment.method.trim().toLowerCase(),
          amount: payment.amount,
          cashReceived: payment.cashReceived,
          createdAt: new Date(),
        }));

        await withTransaction(async (tx) => {
          const oldItems = await tx
            .select({ id: orderItems.id })
            .from(orderItems)
            .where(eq(orderItems.orderId, orderId));

          const oldItemIds = oldItems.map((r) => r.id);
          if (oldItemIds.length > 0) {
            await tx
              .delete(orderItemModifiers)
              .where(inArray(orderItemModifiers.orderItemId, oldItemIds));
            await tx.delete(orderItems).where(inArray(orderItems.id, oldItemIds));
          }
          // The evidence is rewritten with the lines: an edited sale keeps exactly the
          // promotions its remaining items justify.
          await tx.delete(orderPromotions).where(eq(orderPromotions.orderId, orderId));

          const now = new Date();
          const promotionIdsByRef = new Map<string, string>();
          for (const promotion of input.promotions) {
            const id = crypto.randomUUID();
            promotionIdsByRef.set(promotion.ref, id);
            // eslint-disable-next-line no-await-in-loop -- sqlite proxy transaction is sequential
            await tx.insert(orderPromotions).values({
              id,
              orderId,
              promotionId: promotion.promotionId,
              kind: promotion.kind,
              nameSnapshot: promotion.name,
              ruleSnapshot: promotion.ruleSnapshot,
              discountAmount: promotion.discountAmount,
              createdAt: now,
            });
          }

          for (const itemInput of input.items) {
            const itemId = crypto.randomUUID();
            // eslint-disable-next-line no-await-in-loop -- sqlite proxy transaction is sequential
            await tx.insert(orderItems).values({
              id: itemId,
              orderId,
              productId: itemInput.productId,
              quantity: itemInput.quantity,
              unitPrice: itemInput.unitPrice,
              unitCost: itemInput.unitCost,
              discountAmount: itemInput.discountAmount,
              orderPromotionId: itemInput.promotionRef === null ? null : (promotionIdsByRef.get(itemInput.promotionRef) ?? null),
              createdAt: now,
            });

            for (const child of itemInput.children) {
              // eslint-disable-next-line no-await-in-loop -- sqlite proxy transaction is sequential
              await tx.insert(orderItems).values({
                id: crypto.randomUUID(),
                orderId,
                productId: child.productId,
                quantity: child.quantity,
                unitPrice: 0,
                unitCost: 0,
                parentOrderItemId: itemId,
                createdAt: now,
              });
            }

            for (const mod of itemInput.modifiers) {
              // eslint-disable-next-line no-await-in-loop -- sqlite proxy transaction is sequential
              await tx.insert(orderItemModifiers).values({
                id: crypto.randomUUID(),
                orderItemId: itemId,
                groupId: mod.groupId,
                groupName: mod.groupName,
                optionId: mod.optionId,
                optionName: mod.optionName ?? "",
                priceDelta: mod.priceDelta,
                textValue: mod.textValue,
                createdAt: now,
              });
            }
          }

          await tx.delete(payments).where(eq(payments.orderId, orderId));
          await tx.insert(payments).values(normalizedPayments);
          await tx.update(orders).set({ total: newTotal }).where(eq(orders.id, orderId));
        });

        return queryOrderDetail(orderId);
      })(),
      wrapDbError("Failed to update order"),
    );
  },

  addCashMovement(shiftId: string, input: CashMovementInput): ResultAsync<CashMovement, ShiftPersistenceError> {
    return ResultAsync.fromPromise(
      (async () => {
        const now = new Date();
        const id = crypto.randomUUID();
        const [created] = await db
          .insert(cashMovements)
          .values({
            id,
            shiftId,
            type: input.type,
            amount: input.amount,
            reason: input.reason,
            createdAt: now,
          })
          .returning();

        if (!created) {
          throw new ShiftPersistenceError("dbError", { context: "Failed to create cash movement" });
        }

        return rowToCashMovement(created);
      })(),
      wrapDbError("Failed to add cash movement"),
    );
  },

  updateCashMovement(id: string, input: UpdateCashMovementInput): ResultAsync<CashMovement, ShiftPersistenceError> {
    return ResultAsync.fromPromise(
      (async () => {
        const set: Record<string, unknown> = {};
        if (input.type !== undefined) set.type = input.type;
        if (input.amount !== undefined) set.amount = input.amount;
        if (input.reason !== undefined) set.reason = input.reason;

        const [updated] = await db
          .update(cashMovements)
          .set(set)
          .where(eq(cashMovements.id, id))
          .returning();

        if (!updated) {
          throw new ShiftPersistenceError("cashMovementNotFound", { id });
        }

        return rowToCashMovement(updated);
      })(),
      wrapDbError("Failed to update cash movement"),
    );
  },

  deleteCashMovement(id: string): ResultAsync<void, ShiftPersistenceError> {
    return ResultAsync.fromPromise(
      (async () => {
        await db.delete(cashMovements).where(eq(cashMovements.id, id));
      })(),
      wrapDbError("Failed to delete cash movement"),
    );
  },

  listCashMovements(shiftId: string): ResultAsync<CashMovement[], ShiftPersistenceError> {
    return ResultAsync.fromPromise(
      (async () => {
        const rows = await db
          .select()
          .from(cashMovements)
          .where(eq(cashMovements.shiftId, shiftId))
          .orderBy(asc(cashMovements.createdAt));
        return rows.map(rowToCashMovement);
      })(),
      wrapDbError("Failed to list cash movements"),
    );
  },
};
