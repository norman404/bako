import { ORDER_CHANNEL } from "@/modules/order";

import type { ShiftReportOrder, ShiftReportOrderItem, ShiftReportPayment } from "../shift";

export const SALES_FILTER = {
  ALL: "all",
  LOCAL: ORDER_CHANNEL.LOCAL,
  UBER: ORDER_CHANNEL.UBER,
  DIDI: ORDER_CHANNEL.DIDI,
  PENDING: "pending",
  VOIDED: "voided",
} as const;

export type SalesFilter = (typeof SALES_FILTER)[keyof typeof SALES_FILTER];

export const SALE_ACTION = {
  RECEIPT: "receipt",
  COMMAND: "command",
  EDIT: "edit",
  VOID: "void",
} as const;

export type SaleAction = (typeof SALE_ACTION)[keyof typeof SALE_ACTION];

export const MIXED_PAYMENT = "mixed";

export function matchesSalesFilter(order: ShiftReportOrder, filter: SalesFilter): boolean {
  if (filter === SALES_FILTER.ALL) return true;
  if (filter === SALES_FILTER.PENDING) return order.isPending;
  if (filter === SALES_FILTER.VOIDED) return order.isVoided;
  return order.channel === filter;
}

export function countSales(orders: readonly ShiftReportOrder[], filter: SalesFilter): number {
  return orders.filter((order) => matchesSalesFilter(order, filter)).length;
}

export function getSaleActions(order: ShiftReportOrder): SaleAction[] {
  if (order.isVoided) return [];
  const actions: SaleAction[] = [];
  if (!order.isPending) actions.push(SALE_ACTION.RECEIPT);
  if (order.canModify || !order.isPending) actions.push(SALE_ACTION.COMMAND);
  if (order.channel === ORDER_CHANNEL.LOCAL) actions.push(SALE_ACTION.EDIT);
  if (order.canModify) actions.push(SALE_ACTION.VOID);
  return actions;
}

export function summarizeConfirmedSales(orders: readonly ShiftReportOrder[]): { count: number; total: number } {
  const confirmed = orders.filter((order) => !order.isPending && !order.isVoided);
  return { count: confirmed.length, total: confirmed.reduce((sum, order) => sum + order.total, 0) };
}

export function summarizePayment(payments: readonly ShiftReportPayment[]): string | null {
  const methods = new Set(payments.filter((payment) => payment.amount > 0).map((payment) => payment.method));
  if (methods.size > 1) return MIXED_PAYMENT;
  const [method] = methods;
  return method ?? null;
}

export function saleLineTotal(
  item: Pick<ShiftReportOrderItem, "unitPrice" | "quantity" | "discountAmount">,
): number {
  return item.unitPrice * item.quantity - item.discountAmount;
}
