import { describe, expect, it } from "vitest";

import type { CashMovement } from "../shift";
import { classifyCashDifference, sumCashMovements } from "./shift-cash";

function buildMovement(type: CashMovement["type"], amount: number): CashMovement {
  return { id: `${type}-${amount}`, shiftId: "shift", type, amount, reason: "Cambio", createdAt: new Date("2026-01-01T12:00:00Z") };
}

describe("sumCashMovements", () => {
  // CASE: A shift with one entry and two exits
  // VALIDATES: Entries and exits add up apart and the net subtracts one from the other
  it("should separate entries, exits and net", () => {
    // Arrange
    const movements = [buildMovement("income", 20000), buildMovement("expense", 28000), buildMovement("expense", 7000)];

    // Act
    const totals = sumCashMovements(movements);

    // Assert
    expect(totals).toEqual({ income: 20000, expense: 35000, net: -15000 });
  });

  // CASE: A shift without movements
  // VALIDATES: Everything is zero
  it("should return zeros when there are no movements", () => {
    // Arrange
    const movements: CashMovement[] = [];

    // Act
    const totals = sumCashMovements(movements);

    // Assert
    expect(totals).toEqual({ income: 0, expense: 0, net: 0 });
  });
});

describe("classifyCashDifference", () => {
  // CASE: The counted cash matches, exceeds or falls short of the expected cash by a cent
  // VALIDATES: One cent is enough to stop being balanced
  it.each([
    { difference: 0, status: "balanced" },
    { difference: 1, status: "over" },
    { difference: -1, status: "short" },
  ])("should be $status when the difference is $difference", ({ difference, status }) => {
    // Arrange — the difference comes from the table

    // Act
    const result = classifyCashDifference(difference);

    // Assert
    expect(result).toBe(status);
  });
});
