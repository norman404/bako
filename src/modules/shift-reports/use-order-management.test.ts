import { describe, expect, it } from "vitest";

import { createQueryClient } from "@/lib/create-query-client";
import { METRICS_QUERY_KEYS } from "@/modules/metrics";
import type { OrderDetail } from "./order-management";
import { ORDER_QUERY_KEYS, refreshReopenedOrder } from "./use-order-management";

const PAID_ORDER: OrderDetail = {
  id: "order",
  channel: "local",
  deliveryReference: null,
  confirmedAt: new Date(2026, 11, 24, 12, 0),
  orderName: null,
  ticketNumber: 1,
  createdAt: new Date(2026, 11, 24, 12, 0),
  total: 13_500,
  payments: [],
  items: [],
  promotions: [],
  changes: [],
  isVoided: false,
  voidedAt: null,
};

describe("refreshReopenedOrder", () => {
  // CASE: A sale was looked at in the sales list, reopened, and a refund of $45 was saved.
  // VALIDATES: The next screen that opens the sale starts from what was saved, not from the old version.
  it("should show the saved sale when it is opened again", async () => {
    // Arrange
    const queryClient = createQueryClient();
    const refunded: OrderDetail = { ...PAID_ORDER, total: 9_000 };
    queryClient.setQueryData(ORDER_QUERY_KEYS.detail("order"), PAID_ORDER);

    // Act
    await refreshReopenedOrder(queryClient, refunded);

    // Assert
    expect(queryClient.getQueryData<OrderDetail>(ORDER_QUERY_KEYS.detail("order"))?.total).toBe(9_000);
  });

  // CASE: The sales list and the summary were already loaded when a reopened sale is saved.
  // VALIDATES: Both are read again, so their totals include the change.
  it("should reload the sales list and the summary when a reopened sale is saved", async () => {
    // Arrange
    const queryClient = createQueryClient();
    queryClient.setQueryData(ORDER_QUERY_KEYS.reopenable, []);
    queryClient.setQueryData(METRICS_QUERY_KEYS.SALES, []);

    // Act
    await refreshReopenedOrder(queryClient, PAID_ORDER);

    // Assert
    expect(queryClient.getQueryState(ORDER_QUERY_KEYS.reopenable)?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(METRICS_QUERY_KEYS.SALES)?.isInvalidated).toBe(true);
  });
});
