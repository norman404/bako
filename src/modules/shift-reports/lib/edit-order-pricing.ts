import { parseWeeklySchedule, type WeeklySchedule } from "@/lib/weekly-schedule";
import { buildOrderItemsInput } from "@/modules/checkout";
import { calculateItemUnitPrice } from "@/modules/menu";
import { priceCart, type CartItem, type CartPricing } from "@/modules/order";
import {
  PROMOTION_TYPE,
  applyPromotions,
  type PricedCart,
  type PricingLine,
  type Promotion,
  type PromotionType,
} from "@/modules/promotions";

import type {
  OrderDetail,
  OrderDetailItem,
  OrderDetailPromotion,
  UpdateOrderItemInput,
  UpdateOrderPromotionInput,
} from "../order-management";

export interface EditedOrderPricing {
  items: UpdateOrderItemInput[];
  promotions: UpdateOrderPromotionInput[];
  total: number;
  discountByItemId: Map<string, number>;
  additionsPricing: CartPricing;
}

export interface OrderAdditions {
  items: CartItem[];
  promotions: Promotion[];
  applyDiscounts: boolean;
}

interface ItemDiscount {
  quantity: number;
  amount: number;
  ref: string;
}

const NO_ADDITIONS: OrderAdditions = { items: [], promotions: [], applyDiscounts: false };

const ALWAYS_ACTIVE: WeeklySchedule = {
  windows: [{ days: [0, 1, 2, 3, 4, 5, 6], startMinute: 0, endMinute: 1440 }],
  validFrom: null,
  validUntil: null,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

// Edits are priced with the rules frozen on this sale, never the current configuration: a
// promotion edited or deleted since then must not rewrite what the customer was offered.
function snapshotToPromotion(row: OrderDetailPromotion): Promotion | null {
  if (row.kind !== PROMOTION_TYPE.NXM && row.kind !== PROMOTION_TYPE.BUNDLE) return null;
  if (!isRecord(row.ruleSnapshot)) return null;

  const snapshot = row.ruleSnapshot;
  const schedule = parseWeeklySchedule(snapshot.schedule);
  if (!schedule || !Array.isArray(snapshot.targets)) return null;

  const numberOrNull = (value: unknown) => (typeof value === "number" ? value : null);
  return {
    id: row.promotionId ?? row.id,
    name: row.name,
    type: row.kind as PromotionType,
    buyQuantity: numberOrNull(snapshot.buyQuantity),
    payQuantity: numberOrNull(snapshot.payQuantity),
    bundlePrice: numberOrNull(snapshot.bundlePrice),
    schedule,
    isActive: true,
    targets: snapshot.targets.filter(isRecord).map((target) => ({
      productId: typeof target.productId === "string" ? target.productId : null,
      categoryId: typeof target.categoryId === "string" ? target.categoryId : null,
      quantity: typeof target.quantity === "number" ? target.quantity : 1,
    })),
  };
}

function toModifiersInput(item: OrderDetailItem): UpdateOrderItemInput["modifiers"] {
  return item.modifiers.map((modifier) => ({
    groupId: modifier.groupId ?? "",
    groupName: modifier.groupName,
    optionId: modifier.optionId,
    optionName: modifier.optionName,
    priceDelta: modifier.priceDelta,
    textValue: modifier.textValue,
  }));
}

function isComposite(item: OrderDetailItem): boolean {
  return item.children.length > 0;
}

function toPricingLine(item: OrderDetailItem, quantity: number): PricingLine {
  return {
    lineId: item.id,
    productId: item.productId,
    categoryId: item.categoryId ?? "",
    unitPrice: item.unitPrice,
    basePrice: item.unitPrice - item.modifiers.reduce((sum, modifier) => sum + modifier.priceDelta, 0),
    unitAddedAt: Array.from({ length: quantity }, () => item.createdAt.getTime()),
  };
}

function toItemInput(
  item: OrderDetailItem,
  line: Pick<UpdateOrderItemInput, "quantity" | "discountAmount" | "promotionRef">,
): UpdateOrderItemInput {
  return {
    ...line,
    productId: item.productId,
    unitPrice: item.unitPrice,
    unitCost: item.unitCost,
    modifiers: toModifiersInput(item),
    children: [],
    createdAt: item.createdAt,
  };
}

function toPromotionInput(ref: string, promotion: OrderDetailPromotion): UpdateOrderPromotionInput {
  return {
    ref,
    promotionId: promotion.promotionId,
    kind: promotion.kind,
    name: promotion.name,
    ruleSnapshot: promotion.ruleSnapshot,
    discountAmount: promotion.discountAmount,
  };
}

function findBrokenPromotions(order: OrderDetail, editedItems: OrderDetailItem[]): Set<string> {
  const editedQuantity = new Map(editedItems.map((item) => [item.id, item.quantity]));
  return new Set(
    order.items
      .filter((item) => editedQuantity.get(item.id) !== item.quantity)
      .flatMap((item) => (item.orderPromotionId ? [item.orderPromotionId] : [])),
  );
}

function applyFrozenRules(
  items: OrderDetailItem[],
  rules: OrderDetailPromotion[],
): { discounts: Map<string, ItemDiscount[]>; promotions: UpdateOrderPromotionInput[] } {
  const rowByPromotionId = new Map(rules.map((row) => [row.promotionId ?? row.id, row]));
  const promotions = [...rowByPromotionId.values()].flatMap((row) => {
    const promotion = snapshotToPromotion(row);
    return promotion ? [{ ...promotion, schedule: ALWAYS_ACTIVE }] : [];
  });
  const priced = applyPromotions(
    items.map((item) => toPricingLine(item, item.quantity)),
    promotions,
  );

  return {
    discounts: collectDiscounts(priced, "frozen-"),
    promotions: priced.applications.map((application) => ({
      ref: `frozen-${application.ref}`,
      promotionId: application.promotionId,
      kind: application.kind,
      name: application.name,
      ruleSnapshot: rowByPromotionId.get(application.promotionId ?? "")?.ruleSnapshot ?? application.ruleSnapshot,
      discountAmount: application.discountAmount,
    })),
  };
}

function collectDiscounts(priced: PricedCart, refPrefix: string): Map<string, ItemDiscount[]> {
  const discounts = new Map<string, ItemDiscount[]>();
  for (const segment of priced.segments) {
    if (segment.applicationRef === null) continue;
    discounts.set(segment.lineId, [
      ...(discounts.get(segment.lineId) ?? []),
      {
        quantity: segment.quantity,
        amount: segment.discountAmount,
        ref: `${refPrefix}${segment.applicationRef}`,
      },
    ]);
  }
  return discounts;
}

function withoutOneUnit(lines: PricingLine[], lineId: string): PricingLine[] {
  return lines
    .map((line) => (line.lineId === lineId ? { ...line, unitAddedAt: line.unitAddedAt.slice(1) } : line))
    .filter((line) => line.unitAddedAt.length > 0);
}

function priceWithAdditions(paidLines: PricingLine[], newLines: PricingLine[], promotions: Promotion[]): PricedCart {
  const priced = applyPromotions([...paidLines, ...newLines], promotions);
  const newLineIds = new Set(newLines.map((line) => line.lineId));
  const refsWithNewUnits = new Set(
    priced.segments.filter((segment) => newLineIds.has(segment.lineId)).map((segment) => segment.applicationRef),
  );
  const discountOnPaidUnitsAlone = priced.segments.find(
    (segment) => segment.applicationRef !== null && !refsWithNewUnits.has(segment.applicationRef),
  );
  if (!discountOnPaidUnitsAlone) return priced;
  return priceWithAdditions(withoutOneUnit(paidLines, discountOnPaidUnitsAlone.lineId), newLines, promotions);
}

function priceAdditions(
  paidLines: PricingLine[],
  { items, promotions, applyDiscounts }: OrderAdditions,
): { priced: PricedCart; additionsPricing: CartPricing } {
  const priced = priceWithAdditions(
    paidLines,
    items
      .filter((item) => !item.composite)
      .map((item) => ({
        lineId: item.lineId,
        productId: item.product.id,
        categoryId: item.product.categoryId,
        unitPrice: calculateItemUnitPrice(item.product, item.selectedModifiers),
        basePrice: item.product.price,
        unitAddedAt: item.unitAddedAt,
      })),
    applyDiscounts ? promotions : [],
  );
  const composites = priceCart(
    items.filter((item) => item.composite),
    [],
    { applyDiscounts },
  );
  const allSegments = [...priced.segments, ...composites.segments];
  const segments = items.flatMap((item) => allSegments.filter((segment) => segment.lineId === item.lineId));
  const subtotal = segments.reduce((sum, segment) => sum + segment.unitPrice * segment.quantity, 0);
  const discountTotal = segments.reduce((sum, segment) => sum + segment.discountAmount, 0);

  return {
    priced,
    additionsPricing: {
      segments,
      applications: [...priced.applications, ...composites.applications],
      subtotal,
      discountTotal,
      total: subtotal - discountTotal,
      itemsCount: items.reduce((sum, item) => sum + item.quantity, 0),
    },
  };
}

function toAdditionInputs(items: CartItem[], pricing: CartPricing): UpdateOrderItemInput[] {
  return buildOrderItemsInput(items, pricing).map((item) => ({
    productId: item.productId,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    unitCost: item.unitCost,
    modifiers: item.modifiers,
    discountAmount: item.discountAmount ?? 0,
    promotionRef: item.promotionRef ?? null,
    children: item.children ?? [],
    createdAt: null,
  }));
}

// A composite was sold inside its schedule: its per-unit saving is kept as recorded.
function priceKeptComposite(
  order: OrderDetail,
  item: OrderDetailItem,
): { input: UpdateOrderItemInput; promotion: UpdateOrderPromotionInput | null } {
  const original = order.items.find((candidate) => candidate.id === item.id) ?? item;
  const source = order.promotions.find((promotion) => promotion.id === original.orderPromotionId);
  const perUnitDiscount = original.quantity > 0 ? original.discountAmount / original.quantity : 0;
  const discountAmount = source ? Math.round(perUnitDiscount * item.quantity) : 0;
  const ref = `composite-${item.id}`;
  const promotion = source && discountAmount > 0 ? { ...toPromotionInput(ref, source), discountAmount } : null;

  return {
    input: {
      ...toItemInput(item, { quantity: item.quantity, discountAmount, promotionRef: promotion ? ref : null }),
      children: item.children.map((child) => ({
        productId: child.productId,
        quantity: (child.quantity / original.quantity) * item.quantity,
      })),
    },
    promotion,
  };
}

export function priceEditedOrder(
  order: OrderDetail,
  editedItems: OrderDetailItem[],
  additions: OrderAdditions = NO_ADDITIONS,
): EditedOrderPricing {
  const originalQuantity = new Map(order.items.map((item) => [item.id, item.quantity]));
  const broken = findBrokenPromotions(order, editedItems);
  const isIntact = (item: OrderDetailItem) => item.orderPromotionId !== null && !broken.has(item.orderPromotionId);
  const standardItems = editedItems.filter((item) => !isComposite(item));
  const openItems = standardItems.filter((item) => !isIntact(item));
  const hasExtraUnits = openItems.some((item) => item.quantity > (originalQuantity.get(item.id) ?? 0));

  const frozen = applyFrozenRules(
    openItems,
    order.promotions.filter((promotion) => hasExtraUnits || broken.has(promotion.id)),
  );
  const undiscountedLines = openItems
    .map((item) => {
      const discounted = (frozen.discounts.get(item.id) ?? []).reduce((sum, discount) => sum + discount.quantity, 0);
      return toPricingLine(item, item.quantity - discounted);
    })
    .filter((line) => line.unitAddedAt.length > 0);
  const { priced, additionsPricing } = priceAdditions(undiscountedLines, additions);
  const sharedDiscounts = collectDiscounts(priced, "");

  const intactIds = new Set(standardItems.filter(isIntact).map((item) => item.orderPromotionId));
  const promotions = [
    ...order.promotions
      .filter((promotion) => intactIds.has(promotion.id))
      .map((promotion) => toPromotionInput(`kept-${promotion.id}`, promotion)),
    ...frozen.promotions,
  ];

  const paidInputs = editedItems.flatMap((item) => {
    if (isComposite(item)) {
      const composite = priceKeptComposite(order, item);
      if (composite.promotion) promotions.push(composite.promotion);
      return [{ itemId: item.id, input: composite.input }];
    }
    const discounts = isIntact(item)
      ? [{ quantity: item.quantity, amount: item.discountAmount, ref: `kept-${item.orderPromotionId}` }]
      : [...(frozen.discounts.get(item.id) ?? []), ...(sharedDiscounts.get(item.id) ?? [])];
    const remaining = item.quantity - discounts.reduce((sum, discount) => sum + discount.quantity, 0);
    return [
      ...discounts.map(({ quantity, amount, ref }) => ({
        itemId: item.id,
        input: toItemInput(item, { quantity, discountAmount: amount, promotionRef: ref }),
      })),
      ...(remaining > 0
        ? [{ itemId: item.id, input: toItemInput(item, { quantity: remaining, discountAmount: 0, promotionRef: null }) }]
        : []),
    ];
  });

  const discountByItemId = new Map<string, number>();
  for (const { itemId, input } of paidInputs) {
    discountByItemId.set(itemId, (discountByItemId.get(itemId) ?? 0) + input.discountAmount);
  }

  const items = [
    ...paidInputs.map(({ input }) => input),
    ...toAdditionInputs(additions.items, additionsPricing),
  ];
  promotions.push(
    ...additionsPricing.applications.map(({ ref, promotionId, kind, name, ruleSnapshot, discountAmount }) => ({
      ref,
      promotionId,
      kind,
      name,
      ruleSnapshot,
      discountAmount,
    })),
  );

  return {
    items,
    promotions,
    total: items.reduce((sum, item) => sum + item.unitPrice * item.quantity - item.discountAmount, 0),
    discountByItemId,
    additionsPricing,
  };
}
