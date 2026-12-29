import type { OrderDetailPayment, UpdateOrderPaymentInput } from "./order-management";

type PaidAmount = Pick<OrderDetailPayment, "method" | "amount"> & { cashReceived?: number | null };

export interface Refund {
  cash: number;
  card: number;
}

export const NO_REFUND: Refund = { cash: 0, card: 0 };

export function sumPayments(payments: PaidAmount[], method: string): number {
  return payments
    .filter((payment) => payment.method === method)
    .reduce((sum, payment) => sum + payment.amount, 0);
}

function sumCashReceived(payments: PaidAmount[]): number {
  return payments
    .filter((payment) => payment.method === "cash")
    .reduce((sum, payment) => sum + (payment.cashReceived ?? payment.amount), 0);
}

export function planRefund(paid: PaidAmount[], amount: number): Refund {
  const cash = Math.min(sumPayments(paid, "cash"), amount);
  return { cash, card: amount - cash };
}

export function settlePayments(
  paid: PaidAmount[],
  collected: PaidAmount[],
  refund: Refund,
): UpdateOrderPaymentInput[] {
  const all = [...paid, ...collected];
  const cash = sumPayments(all, "cash") - refund.cash;
  const card = sumPayments(all, "card") - refund.card;
  const cardPayment = { method: "card", amount: card, cashReceived: null };

  if (cash > 0 && card > 0) return [{ method: "cash", amount: cash, cashReceived: cash }, cardPayment];
  if (cash === 0 && all.some((payment) => payment.method === "card")) return [cardPayment];
  return [{ method: "cash", amount: cash, cashReceived: Math.max(sumCashReceived(all), cash) }];
}
