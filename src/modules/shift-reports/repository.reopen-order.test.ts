import type { Result } from "neverthrow";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { failNextStatementMatching, openMigratedDatabase, runSql, selectRows } from "@/db/sqlite-test-harness";

import type { UpdateOrderInput, UpdateOrderItemInput } from "./order-management";
import { shiftDrizzleRepository } from "./repository";

vi.mock("@tauri-apps/api/core", async () => (await import("@/db/sqlite-test-harness")).tauriCoreMock);

const ACTIVE_SHIFT = "shift-active";
const CLOSED_SHIFT = "shift-closed";
const DAY = 24 * 60 * 60 * 1000;

interface SaleSeed {
  id: string;
  ticketNumber: number;
  shiftId?: string | null;
  channel?: string;
  soldAt?: number;
  voidedAt?: number | null;
}

function setShiftsEnabled(isEnabled: boolean) {
  runSql(
    "INSERT INTO feature_flags (key, value, updated_at) VALUES ('shift_management_enabled', ?1, 0) ON CONFLICT (key) DO UPDATE SET value = ?1",
    String(isEnabled),
  );
}

function seedSale({
  id,
  ticketNumber,
  shiftId = ACTIVE_SHIFT,
  channel = "local",
  soldAt = Date.now(),
  voidedAt = null,
}: SaleSeed) {
  runSql(
    `INSERT INTO orders (id, ticket_number, total, created_at, confirmed_at, shift_id, financial_shift_id, channel, delivery_reference, voided_at)
      VALUES (?1, ?2, 9000, ?3, ?3, ?4, ?4, ?5, ?6, ?7)`,
    id,
    ticketNumber,
    soldAt,
    shiftId,
    channel,
    channel === "local" ? null : "APP-1",
    voidedAt,
  );
  runSql(
    "INSERT INTO order_items (id, order_id, product_id, quantity, unit_price, unit_cost, created_at) VALUES (?1 || '-item', ?1, 'taco-pastor', 2, 4500, 0, ?2)",
    id,
    soldAt,
  );
  runSql(
    "INSERT INTO payments (id, order_id, method, amount, cash_received, created_at) VALUES (?1 || '-pay', ?1, 'cash', 9000, 10000, ?2)",
    id,
    soldAt,
  );
}

function item(productId: string, quantity: number, unitPrice: number): UpdateOrderItemInput {
  return {
    productId,
    quantity,
    unitPrice,
    unitCost: 0,
    discountAmount: 0,
    promotionRef: null,
    modifiers: [],
    children: [],
    createdAt: null,
  };
}

const WITH_SODA: UpdateOrderInput = {
  items: [item("taco-pastor", 2, 4_500), item("coca-cola", 1, 2_500)],
  promotions: [],
  payments: [
    { method: "cash", amount: 9_000, cashReceived: 9_000 },
    { method: "card", amount: 2_500, cashReceived: null },
  ],
};
const ONE_TACO_LESS: UpdateOrderInput = {
  items: [item("taco-pastor", 1, 4_500)],
  promotions: [],
  payments: [{ method: "cash", amount: 4_500, cashReceived: 10_000 }],
};
const UNCHANGED: UpdateOrderInput = {
  items: [item("taco-pastor", 2, 4_500)],
  promotions: [],
  payments: [{ method: "cash", amount: 9_000, cashReceived: 10_000 }],
};

function valueOf<T, E>(result: Result<T, E>): T {
  if (result.isErr()) throw result.error;
  return result.value;
}

function errorOf<T, E>(result: Result<T, E>): E {
  if (result.isOk()) throw new Error("Expected the operation to fail");
  return result.error;
}

function readSale(id: string) {
  return {
    total: selectRows("SELECT total FROM orders WHERE id = ?", id),
    items: selectRows("SELECT product_id, quantity FROM order_items WHERE order_id = ? ORDER BY product_id", id),
    payments: selectRows("SELECT method, amount FROM payments WHERE order_id = ? ORDER BY method", id),
    changes: selectRows("SELECT count(*) AS count FROM order_changes WHERE order_id = ?", id),
  };
}

const UNTOUCHED_SALE = {
  total: [{ total: 9_000 }],
  items: [{ product_id: "taco-pastor", quantity: 2 }],
  payments: [{ method: "cash", amount: 9_000 }],
  changes: [{ count: 0 }],
};

beforeEach(async () => {
  await openMigratedDatabase();
  setShiftsEnabled(true);
  runSql("INSERT INTO shifts (id, opened_at, status) VALUES (?, 1, 'active')", ACTIVE_SHIFT);
  runSql("INSERT INTO shifts (id, opened_at, closed_at, status) VALUES (?, 0, 1, 'closed')", CLOSED_SHIFT);
  seedSale({ id: "sale", ticketNumber: 12 });
});

describe("reopenOrder", () => {
  // CASE: A cash sale of $90 is reopened to add a $25 soda paid with card.
  // VALIDATES: The same ticket carries the new total and payments, and its history says what changed.
  it("should update the sale and record the change when a product is added", async () => {
    // Act
    const result = await shiftDrizzleRepository.reopenOrder("sale", WITH_SODA, { seenChanges: 0 });

    // Assert
    const order = valueOf(result);
    expect(order).toMatchObject({ ticketNumber: 12, total: 11_500 });
    expect(order.changes).toMatchObject([
      {
        addedItems: [{ name: "Coca Cola", quantity: 1, modifiers: [] }],
        removedItems: [],
        totalBefore: 9_000,
        totalAfter: 11_500,
        cashChange: 0,
        cardChange: 2_500,
        reason: null,
      },
    ]);
    expect(readSale("sale").payments).toEqual([
      { method: "card", amount: 2_500 },
      { method: "cash", amount: 9_000 },
    ]);
  });

  // CASE: One of two tacos is returned with a reason.
  // VALIDATES: The refund and its reason stay in the history.
  it("should record the refund and its reason when a product is removed", async () => {
    // Act
    const result = await shiftDrizzleRepository.reopenOrder(
      "sale",
      { ...ONE_TACO_LESS, reason: "  Salió frío " },
      { seenChanges: 0 },
    );

    // Assert
    expect(valueOf(result).changes).toMatchObject([
      { removedItems: [{ name: "Taco al pastor", quantity: 1 }], cashChange: -4_500, reason: "Salió frío" },
    ]);
  });

  // CASE: Money is returned with a blank or too short reason.
  // VALIDATES: The refund is rejected and the sale keeps its items and payments.
  it.each([undefined, "  ", "ab"])("should reject a refund when the reason is %j", async (reason) => {
    // Act
    const result = await shiftDrizzleRepository.reopenOrder("sale", { ...ONE_TACO_LESS, reason }, { seenChanges: 0 });

    // Assert
    expect(errorOf(result)).toMatchObject({ code: "changeReasonRequired" });
    expect(readSale("sale")).toEqual(UNTOUCHED_SALE);
  });

  // CASE: The sale stopped being reopenable while it was on screen.
  // VALIDATES: Nothing is written and the cashier gets the specific reason.
  it.each([
    ["its shift was closed", { shiftId: CLOSED_SHIFT }, "saleNotReopenable"],
    ["it was voided", { voidedAt: 5 }, "orderAlreadyVoided"],
    ["it came from a delivery app", { channel: "uber" }, "deliveryEditNotAllowed"],
  ])("should reject the change when %s", async (_case, seed, code) => {
    // Arrange
    seedSale({ id: "other", ticketNumber: 13, ...seed });

    // Act
    const result = await shiftDrizzleRepository.reopenOrder("other", WITH_SODA, { seenChanges: 0 });

    // Assert
    expect(errorOf(result)).toMatchObject({ code });
    expect(readSale("other")).toEqual(UNTOUCHED_SALE);
  });

  // CASE: Another window changed the sale after it was loaded.
  // VALIDATES: The second save is rejected instead of overwriting the first change.
  it("should reject the change when the sale was modified after loading it", async () => {
    // Arrange
    await shiftDrizzleRepository.reopenOrder("sale", WITH_SODA, { seenChanges: 0 });

    // Act
    const result = await shiftDrizzleRepository.reopenOrder(
      "sale",
      { ...ONE_TACO_LESS, reason: "Salió frío" },
      { seenChanges: 0 },
    );

    // Assert
    expect(errorOf(result)).toMatchObject({ code: "orderChangedElsewhere" });
    expect(readSale("sale").total).toEqual([{ total: 11_500 }]);
  });

  // CASE: Every product is removed or the payments do not add up to the new total.
  // VALIDATES: The sale is never left empty or with money that does not match.
  it.each([
    ["emptyOrder", { ...UNCHANGED, items: [], reason: "Se canceló" }],
    ["invalidOrderPayment", { ...WITH_SODA, payments: UNCHANGED.payments }],
  ])("should fail with %s when the change is inconsistent", async (code, input) => {
    // Act
    const result = await shiftDrizzleRepository.reopenOrder("sale", input, { seenChanges: 0 });

    // Assert
    expect(errorOf(result)).toMatchObject({ code });
    expect(readSale("sale")).toEqual(UNTOUCHED_SALE);
  });

  // CASE: The database fails while writing the history, the last step of the change.
  // VALIDATES: The sale goes back to what it was instead of changing without a record.
  it("should leave the sale untouched when its history cannot be written", async () => {
    // Arrange
    failNextStatementMatching(/insert into "order_changes"/i);

    // Act
    const result = await shiftDrizzleRepository.reopenOrder("sale", WITH_SODA, { seenChanges: 0 });

    // Assert
    expect(result.isErr()).toBe(true);
    expect(readSale("sale")).toEqual(UNTOUCHED_SALE);
  });
});

describe("updateOrder history", () => {
  // CASE: A sale is edited from Administración instead of the register.
  // VALIDATES: That path leaves the same record, so it is not a way around the history.
  it("should record the change when a sale is edited from the shift report", async () => {
    // Act
    const result = await shiftDrizzleRepository.updateOrder("sale", ONE_TACO_LESS);

    // Assert
    expect(valueOf(result).changes).toMatchObject([{ totalBefore: 9_000, totalAfter: 4_500, cashChange: -4_500 }]);
  });

  // CASE: The editor is saved without changing anything.
  // VALIDATES: The history does not fill up with empty entries.
  it("should record nothing when the sale is saved unchanged", async () => {
    // Act
    const result = await shiftDrizzleRepository.updateOrder("sale", UNCHANGED);

    // Assert
    expect(valueOf(result).changes).toEqual([]);
  });

  // CASE: The report of the shift is opened after a sale changed.
  // VALIDATES: The report carries the history of each sale.
  it("should include the changes in the shift report", async () => {
    // Arrange
    await shiftDrizzleRepository.updateOrder("sale", WITH_SODA);

    // Act
    const report = await shiftDrizzleRepository.getReport(ACTIVE_SHIFT);

    // Assert
    expect(valueOf(report)?.orders).toMatchObject([{ orderId: "sale", changes: [{ cardChange: 2_500 }] }]);
  });
});

describe("listReopenableSales", () => {
  // CASE: The shift has local, voided and delivery sales, plus one from a closed shift.
  // VALIDATES: Only what the register can reopen is offered, newest first, marking modified sales.
  it("should list only the local sales of the open shift", async () => {
    // Arrange
    seedSale({ id: "newer", ticketNumber: 20 });
    seedSale({ id: "voided", ticketNumber: 21, voidedAt: 5 });
    seedSale({ id: "uber", ticketNumber: 22, channel: "uber" });
    seedSale({ id: "previous", ticketNumber: 3, shiftId: CLOSED_SHIFT });
    await shiftDrizzleRepository.reopenOrder("sale", WITH_SODA, { seenChanges: 0 });

    // Act
    const sales = await shiftDrizzleRepository.listReopenableSales();

    // Assert
    expect(valueOf(sales)).toMatchObject([
      { id: "newer", ticketNumber: 20, isModified: false },
      { id: "sale", ticketNumber: 12, total: 11_500, isModified: true },
    ]);
  });

  // CASE: The business works without shifts.
  // VALIDATES: Today's sales can be reopened and yesterday's cannot.
  it("should list only today's sales when shifts are off", async () => {
    // Arrange
    setShiftsEnabled(false);
    seedSale({ id: "today", ticketNumber: 20, shiftId: null });
    seedSale({ id: "yesterday", ticketNumber: 5, shiftId: null, soldAt: Date.now() - DAY });

    // Act
    const sales = await shiftDrizzleRepository.listReopenableSales();

    // Assert
    expect(valueOf(sales).map((sale) => sale.id)).toEqual(["today", "sale"]);
  });

  // CASE: Shifts are on but none is open.
  // VALIDATES: There is nothing to reopen.
  it("should list nothing when no shift is open", async () => {
    // Arrange
    runSql("UPDATE shifts SET status = 'closed'");

    // Act
    const sales = await shiftDrizzleRepository.listReopenableSales();

    // Assert
    expect(valueOf(sales)).toEqual([]);
  });
});
