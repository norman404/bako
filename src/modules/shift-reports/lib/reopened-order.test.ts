import { describe, expect, it } from "vitest";

import type { Product } from "@/modules/menu";
import type { CartItem } from "@/modules/order";
import { PROMOTION_TYPE, type Promotion } from "@/modules/promotions";

import type { OrderDetail, OrderDetailItem, ReopenableSale } from "../order-management";
import type { OrderAdditions } from "./edit-order-pricing";
import { filterReopenableSales, summarizeReopenedOrder } from "./reopened-order";

const SOLD_AT = new Date(2026, 8, 21, 12, 0);
const REOPENED_AT = new Date(2026, 8, 21, 18, 0).getTime();
const ALL_DAY = {
  windows: [{ days: [0, 1, 2, 3, 4, 5, 6], startMinute: 0, endMinute: 1440 }],
  validFrom: null,
  validUntil: null,
};
const MORNING = { ...ALL_DAY, windows: [{ ...ALL_DAY.windows[0], startMinute: 480, endMinute: 840 }] };

const LATTE: Product = {
  id: "latte",
  categoryId: "coffee",
  menuIds: [],
  name: "Latte",
  description: "",
  price: 5_500,
  costPrice: 1_500,
  prepTimeMinutes: 2,
  image: "",
  isPopular: false,
  kind: "standard",
  availabilitySchedule: null,
  components: [],
  createdAt: new Date(0),
  updatedAt: new Date(0),
  deletedAt: null,
};

const TWO_FOR_ONE: Promotion = {
  id: "promo-latte",
  name: "2x1 Latte",
  type: PROMOTION_TYPE.NXM,
  buyQuantity: 2,
  payQuantity: 1,
  bundlePrice: null,
  schedule: ALL_DAY,
  isActive: true,
  targets: [{ productId: "latte", categoryId: null, quantity: 1 }],
};

const NOTHING_NEW: OrderAdditions = { items: [], promotions: [TWO_FOR_ONE], applyDiscounts: true };

function paidLattes(changes: Partial<OrderDetailItem>): OrderDetailItem {
  return {
    id: "paid-latte",
    productId: "latte",
    productName: "Latte",
    categoryId: "coffee",
    quantity: 1,
    unitPrice: 5_000,
    unitCost: 1_500,
    discountAmount: 0,
    orderPromotionId: null,
    promotionName: null,
    modifiers: [],
    children: [],
    createdAt: SOLD_AT,
    ...changes,
  };
}

function paidOrder(items: OrderDetailItem[], promotions: OrderDetail["promotions"] = []): OrderDetail {
  return {
    id: "order",
    channel: "local",
    deliveryReference: null,
    confirmedAt: SOLD_AT,
    orderName: null,
    ticketNumber: 12,
    createdAt: SOLD_AT,
    total: items.reduce((sum, item) => sum + item.unitPrice * item.quantity - item.discountAmount, 0),
    payments: [],
    items,
    promotions,
    changes: [],
    isVoided: false,
    voidedAt: null,
  };
}

function newLattes(quantity: number): CartItem {
  return {
    lineId: "new-latte",
    product: LATTE,
    quantity,
    selectedModifiers: [],
    unitAddedAt: Array.from({ length: quantity }, () => REOPENED_AT),
  };
}

const MORNING_SALE = paidOrder(
  [paidLattes({ quantity: 2, discountAmount: 5_000, orderPromotionId: "op", promotionName: "2x1 Latte" })],
  [
    {
      id: "op",
      promotionId: "promo-latte",
      kind: "nxm",
      name: "2x1 Latte",
      ruleSnapshot: {
        type: "nxm",
        buyQuantity: 2,
        payQuantity: 1,
        bundlePrice: null,
        targets: TWO_FOR_ONE.targets,
        schedule: MORNING,
      },
      discountAmount: 5_000,
    },
  ],
);

describe("summarizeReopenedOrder", () => {
  // CASE: A sale is reopened while a 2x1 that did not exist at checkout is active.
  // VALIDATES: Opening a sale never moves its total, so nothing is owed until something changes.
  it("should owe nothing when a reopened sale has no changes", () => {
    // Arrange
    const order = paidOrder([paidLattes({ quantity: 2 })]);

    // Act
    const summary = summarizeReopenedOrder(order, {}, NOTHING_NEW);

    // Assert
    expect(summary).toMatchObject({ difference: 0, hasChanges: false, isEmpty: false });
  });

  // CASE: The latte went from $50 to $55 after the sale and the customer orders another one.
  // VALIDATES: The paid latte keeps its price and only the new one uses the current price.
  it("should charge only the new item at the current price", () => {
    // Arrange
    const order = paidOrder([paidLattes({})]);
    const additions = { items: [newLattes(1)], promotions: [], applyDiscounts: true };

    // Act
    const summary = summarizeReopenedOrder(order, {}, additions);

    // Assert
    expect(summary).toMatchObject({ difference: 5_500, hasChanges: true });
    expect(summary.pricing.items.map((item) => [item.unitPrice, item.createdAt])).toEqual([
      [5_000, SOLD_AT],
      [5_500, null],
    ]);
  });

  // CASE: A paid latte plus a new one complete a 2x1.
  // VALIDATES: The promotion spans both and discounts the cheaper paid latte.
  it("should apply a current promotion when the new item completes it", () => {
    // Arrange
    const order = paidOrder([paidLattes({})]);
    const additions = { items: [newLattes(1)], promotions: [TWO_FOR_ONE], applyDiscounts: true };

    // Act
    const summary = summarizeReopenedOrder(order, {}, additions);

    // Assert
    expect(summary.difference).toBe(500);
    expect(summary.pricing.promotions).toMatchObject([{ promotionId: "promo-latte", discountAmount: 5_000 }]);
  });

  // CASE: Two lattes were paid in full and a third is added during a 2x1.
  // VALIDATES: The new latte earns one 2x1 and the paid ones do not form another by themselves.
  it("should not discount paid items among themselves when something is added", () => {
    // Arrange
    const order = paidOrder([paidLattes({ quantity: 3 })]);
    const additions = { items: [newLattes(1)], promotions: [TWO_FOR_ONE], applyDiscounts: true };

    // Act
    const summary = summarizeReopenedOrder(order, {}, additions);

    // Assert
    expect(summary.pricing.promotions).toHaveLength(1);
    expect(summary.difference).toBe(500);
  });

  // CASE: Promotions are turned off in Settings when the sale is reopened.
  // VALIDATES: New items pay full price while the discount already earned stays.
  it("should keep the earned discount and charge new items in full when promotions are off", () => {
    // Arrange
    const additions = { items: [newLattes(2)], promotions: [TWO_FOR_ONE], applyDiscounts: false };

    // Act
    const summary = summarizeReopenedOrder(MORNING_SALE, {}, additions);

    // Assert
    expect(summary.difference).toBe(11_000);
    expect(summary.pricing.promotions).toMatchObject([{ discountAmount: 5_000 }]);
  });

  // CASE: One of the two lattes of a morning 2x1 is returned in the afternoon.
  // VALIDATES: The free latte is worth nothing, so there is no money to give back.
  it("should give nothing back when the free unit of a promotion is removed", () => {
    // Act
    const summary = summarizeReopenedOrder(MORNING_SALE, { "paid-latte": 1 }, NOTHING_NEW);

    // Assert
    expect(summary).toMatchObject({ difference: 0, hasChanges: true });
    expect(summary.lines).toMatchObject([{ keptQuantity: 1, removedQuantity: 1, netTotal: 5_000, difference: 0 }]);
    expect(summary.pricing.promotions).toEqual([]);
  });

  // CASE: Two of four morning 2x1 lattes are returned after the promotion hours.
  // VALIDATES: The remaining pair keeps the 2x1 it already earned.
  it("should keep an earned promotion when its hours have passed", () => {
    // Arrange
    const [lattes] = MORNING_SALE.items;
    const order = {
      ...MORNING_SALE,
      total: 10_000,
      items: [{ ...lattes, quantity: 4, discountAmount: 10_000, createdAt: new Date(REOPENED_AT) }],
      promotions: [{ ...MORNING_SALE.promotions[0], discountAmount: 10_000 }],
    };

    // Act
    const summary = summarizeReopenedOrder(order, { "paid-latte": 2 }, NOTHING_NEW);

    // Assert
    expect(summary.difference).toBe(-5_000);
    expect(summary.pricing.promotions).toMatchObject([{ discountAmount: 5_000 }]);
  });

  // CASE: Every product is removed.
  // VALIDATES: The sale is reported as empty, which blocks saving it.
  it("should report an empty sale when everything is removed", () => {
    // Act
    const summary = summarizeReopenedOrder(MORNING_SALE, { "paid-latte": 0 }, NOTHING_NEW);

    // Assert
    expect(summary).toMatchObject({ difference: -5_000, isEmpty: true });
  });
});

describe("filterReopenableSales", () => {
  const SALES: ReopenableSale[] = [
    { id: "a", ticketNumber: 12, orderName: "Mesa 4", createdAt: SOLD_AT, total: 100, isModified: false },
    { id: "b", ticketNumber: 41, orderName: null, createdAt: SOLD_AT, total: 100, isModified: false },
  ];

  // CASE: The cashier searches by ticket number or by the name on the order.
  // VALIDATES: Both find the sale, with or without "#", and an empty search shows everything.
  it.each([
    ["#12", ["a"]],
    ["4", ["a", "b"]],
    ["mesa", ["a"]],
    ["  ", ["a", "b"]],
    ["99", []],
  ])("should find the matching sales when searching %j", (query, expected) => {
    // Act
    const found = filterReopenableSales(SALES, query);

    // Assert
    expect(found.map((sale) => sale.id)).toEqual(expected);
  });
});
