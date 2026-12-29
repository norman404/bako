import { describe, expect, it } from "vitest";

import { NO_REFUND, planRefund, settlePayments } from "./order-settlement";

const PAID_CASH = [{ method: "cash", amount: 13_500, cashReceived: 20_000 }];
const PAID_CARD = [{ method: "card", amount: 13_500, cashReceived: null }];
const PAID_MIXED = [
  { method: "cash", amount: 3_500, cashReceived: 3_500 },
  { method: "card", amount: 10_000, cashReceived: null },
];

describe("planRefund", () => {
  // CASE: A sale paid with a single method gives money back.
  // VALIDATES: The refund goes back through the method the customer used.
  it.each([
    ["cash", PAID_CASH, { cash: 4_500, card: 0 }],
    ["card", PAID_CARD, { cash: 0, card: 4_500 }],
  ])("should refund through %s when the sale was paid with it", (_method, paid, expected) => {
    // Act
    const refund = planRefund(paid, 4_500);

    // Assert
    expect(refund).toEqual(expected);
  });

  // CASE: A mixed sale refunds more than its cash part.
  // VALIDATES: Cash goes first and the card covers only the rest.
  it("should use the card only for what the cash part cannot cover", () => {
    // Act
    const refund = planRefund(PAID_MIXED, 4_500);

    // Assert
    expect(refund).toEqual({ cash: 3_500, card: 1_000 });
  });
});

describe("settlePayments", () => {
  // CASE: A cash sale pays $50 more in cash with a $100 bill.
  // VALIDATES: One cash payment keeps everything received, so the change on the ticket adds up.
  it("should merge an extra cash charge into the original cash payment", () => {
    // Act
    const payments = settlePayments(PAID_CASH, [{ method: "cash", amount: 5_000, cashReceived: 10_000 }], NO_REFUND);

    // Assert
    expect(payments).toEqual([{ method: "cash", amount: 18_500, cashReceived: 30_000 }]);
  });

  // CASE: A cash sale pays the difference with card.
  // VALIDATES: The sale ends with one payment per method and an exact cash part.
  it("should add a card payment when the difference is charged to the card", () => {
    // Act
    const payments = settlePayments(PAID_CASH, [{ method: "card", amount: 5_000, cashReceived: null }], NO_REFUND);

    // Assert
    expect(payments).toEqual([
      { method: "cash", amount: 13_500, cashReceived: 13_500 },
      { method: "card", amount: 5_000, cashReceived: null },
    ]);
  });

  // CASE: A mixed sale gives back its whole cash part and some of the card.
  // VALIDATES: The emptied method disappears instead of staying as a zero payment.
  it("should drop the cash payment when the refund empties it", () => {
    // Act
    const payments = settlePayments(PAID_MIXED, [], { cash: 3_500, card: 1_000 });

    // Assert
    expect(payments).toEqual([{ method: "card", amount: 9_000, cashReceived: null }]);
  });

  // CASE: A swap leaves the total unchanged.
  // VALIDATES: The original payments stay exactly as they were charged.
  it.each([
    ["cash", PAID_CASH],
    ["card", PAID_CARD],
    ["mixed", PAID_MIXED],
  ])("should keep a %s sale paid as it was when nothing is owed", (_name, paid) => {
    // Act
    const payments = settlePayments(paid, [], NO_REFUND);

    // Assert
    expect(payments).toEqual(paid);
  });

  // CASE: Everything left on a cash sale is free.
  // VALIDATES: The sale keeps one payment of zero, which the database requires.
  it("should keep a zero cash payment when the refund returns everything", () => {
    // Act
    const payments = settlePayments(PAID_CASH, [], { cash: 13_500, card: 0 });

    // Assert
    expect(payments).toEqual([{ method: "cash", amount: 0, cashReceived: 20_000 }]);
  });
});
