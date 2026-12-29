import { beforeEach, describe, expect, it } from "vitest";

import { useOrderStore } from "@/modules/order";

import type { OrderDetail } from "./order-management";
import { useReopenedOrderStore } from "./reopened-order-store";

const PAID: OrderDetail = {
  id: "sale",
  channel: "local",
  deliveryReference: null,
  confirmedAt: new Date(0),
  orderName: null,
  ticketNumber: 12,
  createdAt: new Date(0),
  total: 4_500,
  payments: [],
  items: [],
  promotions: [],
  changes: [],
  isVoided: false,
  voidedAt: null,
};

beforeEach(() => {
  useOrderStore.setState(useOrderStore.getInitialState(), true);
  useReopenedOrderStore.setState(useReopenedOrderStore.getInitialState(), true);
});

describe("reopened order", () => {
  // CASE: The cashier has an Uber order in progress and reopens a paid sale.
  // VALIDATES: The sale starts with an empty cart and the order in progress comes back untouched.
  it("should set the account in progress aside and bring it back when the sale is closed", () => {
    // Arrange
    useOrderStore.setState({ orderName: "Mesa 4", channel: "uber", deliveryReference: "APP-42" });

    // Act
    useReopenedOrderStore.getState().reopen(PAID);
    const whileReopened = useOrderStore.getState();
    useReopenedOrderStore.getState().close();
    const afterClosing = useOrderStore.getState();

    // Assert
    expect(whileReopened).toMatchObject({ orderName: "", channel: "local", deliveryReference: "" });
    expect(afterClosing).toMatchObject({ orderName: "Mesa 4", channel: "uber", deliveryReference: "APP-42" });
    expect(useReopenedOrderStore.getState().order).toBeNull();
  });

  // CASE: A second sale is reopened before finishing the first one.
  // VALIDATES: The first stays open, so the account set aside is never overwritten.
  it("should ignore a second sale when one is already reopened", () => {
    // Arrange
    useOrderStore.setState({ orderName: "Mesa 4" });
    useReopenedOrderStore.getState().reopen(PAID);

    // Act
    useReopenedOrderStore.getState().reopen({ ...PAID, id: "other" });

    // Assert
    expect(useReopenedOrderStore.getState()).toMatchObject({ order: { id: "sale" }, parkedOrder: { orderName: "Mesa 4" } });
  });
});
