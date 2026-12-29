import { describe, expect, it } from "vitest";

import { ORDER_CHANNEL } from "@/modules/order";
import type { ShiftReportOrder } from "../shift";
import {
  countSales,
  getSaleActions,
  matchesSalesFilter,
  SALES_FILTER,
  saleLineTotal,
  summarizeConfirmedSales,
  summarizePayment,
  type SalesFilter,
} from "./sales-list";

function sale(changes: Partial<ShiftReportOrder>): ShiftReportOrder {
  return {
    orderId: "sale",
    channel: ORDER_CHANNEL.LOCAL,
    deliveryReference: null,
    isPending: false,
    canModify: true,
    orderName: null,
    ticketNumber: 1,
    createdAt: new Date(2026, 11, 22, 12, 0),
    total: 4500,
    payments: [],
    itemCount: 1,
    items: [],
    changes: [],
    isVoided: false,
    ...changes,
  };
}

const LOCAL = sale({ orderId: "local" });
const VOIDED = sale({ orderId: "voided", isVoided: true });
const UBER = sale({ orderId: "uber", channel: ORDER_CHANNEL.UBER, total: 9000 });
const PENDING_DIDI = sale({ orderId: "didi", channel: ORDER_CHANNEL.DIDI, isPending: true, total: 0 });
const SALES = [LOCAL, VOIDED, UBER, PENDING_DIDI];

describe("matchesSalesFilter", () => {
  // CASE: A shift with a local sale, a voided one, a collected delivery and a pending one
  // VALIDATES: Each filter leaves only its sales, and a voided local sale is still local
  it.each<{ filter: SalesFilter; ids: string[] }>([
    { filter: SALES_FILTER.ALL, ids: ["local", "voided", "uber", "didi"] },
    { filter: SALES_FILTER.LOCAL, ids: ["local", "voided"] },
    { filter: SALES_FILTER.UBER, ids: ["uber"] },
    { filter: SALES_FILTER.DIDI, ids: ["didi"] },
    { filter: SALES_FILTER.PENDING, ids: ["didi"] },
    { filter: SALES_FILTER.VOIDED, ids: ["voided"] },
  ])("should leave $ids with the filter $filter", ({ filter, ids }) => {
    // Arrange — SALES has one sale of each kind

    // Act
    const visible = SALES.filter((order) => matchesSalesFilter(order, filter));

    // Assert
    expect(visible.map((order) => order.orderId)).toEqual(ids);
    expect(countSales(SALES, filter)).toBe(ids.length);
  });
});

describe("getSaleActions", () => {
  // CASE: Every state a sale can be in, in an open shift and in a closed one
  // VALIDATES: Only what still makes sense for that sale is offered
  it.each<{ state: string; order: ShiftReportOrder; actions: string[] }>([
    { state: "local", order: LOCAL, actions: ["receipt", "command", "edit", "void"] },
    { state: "local in a closed shift", order: sale({ canModify: false }), actions: ["receipt", "command", "edit"] },
    { state: "voided", order: VOIDED, actions: [] },
    { state: "collected delivery", order: UBER, actions: ["receipt", "command", "void"] },
    { state: "pending delivery", order: PENDING_DIDI, actions: ["command", "void"] },
    {
      state: "pending delivery in a closed shift",
      order: sale({ channel: ORDER_CHANNEL.DIDI, isPending: true, canModify: false }),
      actions: [],
    },
  ])("should offer $actions when the sale is $state", ({ order, actions }) => {
    // Arrange — the sale comes from the table

    // Act
    const offered = getSaleActions(order);

    // Assert
    expect(offered).toEqual(actions);
  });
});

describe("summarizeConfirmedSales", () => {
  // CASE: A shift that also has a voided sale and a pending delivery
  // VALIDATES: Neither of them counts or adds money
  it("should leave out voided and pending sales", () => {
    // Arrange — SALES has two confirmed sales

    // Act
    const summary = summarizeConfirmedSales(SALES);

    // Assert
    expect(summary).toEqual({ count: 2, total: 13500 });
  });
});

describe("summarizePayment", () => {
  // CASE: One payment, two different ones, a repeated one, a payment of zero and none
  // VALIDATES: Only money that was really collected decides the label
  it.each([
    { methods: [["cash", 4500]], summary: "cash" },
    { methods: [["cash", 2000], ["card", 2500]], summary: "mixed" },
    { methods: [["card", 2000], ["card", 2500]], summary: "card" },
    { methods: [["cash", 0], ["platform", 4500]], summary: "platform" },
    { methods: [["cash", 0]], summary: null },
    { methods: [], summary: null },
  ] as { methods: [string, number][]; summary: string | null }[])(
    "should say $summary for $methods",
    ({ methods, summary }) => {
      // Arrange
      const payments = methods.map(([method, amount]) => ({ method, amount, cashReceived: null }));

      // Act
      const label = summarizePayment(payments);

      // Assert
      expect(label).toBe(summary);
    },
  );
});

describe("saleLineTotal", () => {
  // CASE: Three tacos of 45 on a 3x2
  // VALIDATES: The line shows what was charged, not the unit price
  it("should charge every unit minus the discount", () => {
    // Arrange
    const line = { unitPrice: 4500, quantity: 3, discountAmount: 4500 };

    // Act
    const total = saleLineTotal(line);

    // Assert
    expect(total).toBe(9000);
  });
});
