import type { CashMovement } from "../shift";

export const CASH_DIFFERENCE = {
  BALANCED: "balanced",
  OVER: "over",
  SHORT: "short",
} as const;

export type CashDifferenceStatus = (typeof CASH_DIFFERENCE)[keyof typeof CASH_DIFFERENCE];

export interface CashMovementTotals {
  income: number;
  expense: number;
  net: number;
}

export function classifyCashDifference(difference: number): CashDifferenceStatus {
  if (difference === 0) return CASH_DIFFERENCE.BALANCED;
  return difference > 0 ? CASH_DIFFERENCE.OVER : CASH_DIFFERENCE.SHORT;
}

export function sumCashMovements(movements: CashMovement[]): CashMovementTotals {
  const totals = { income: 0, expense: 0 };
  for (const movement of movements) totals[movement.type] += movement.amount;
  return { ...totals, net: totals.income - totals.expense };
}

export function getSignedAmount(movement: CashMovement): number {
  return movement.type === "income" ? movement.amount : -movement.amount;
}
