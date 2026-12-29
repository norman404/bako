import type { OrderDetail, OrderDetailItem, ReopenableSale } from "../order-management";
import { priceEditedOrder, type EditedOrderPricing, type OrderAdditions } from "./edit-order-pricing";

export interface ReopenedLine {
  item: OrderDetailItem;
  keptQuantity: number;
  removedQuantity: number;
  netTotal: number;
  difference: number;
}

export interface ReopenedOrderSummary {
  lines: ReopenedLine[];
  pricing: EditedOrderPricing;
  difference: number;
  hasChanges: boolean;
  isEmpty: boolean;
}

export type KeptQuantities = Record<string, number>;

export function summarizeReopenedOrder(
  order: OrderDetail,
  keptQuantities: KeptQuantities,
  additions: OrderAdditions,
): ReopenedOrderSummary {
  const keptQuantity = (item: OrderDetailItem) => keptQuantities[item.id] ?? item.quantity;
  const keptItems = order.items
    .map((item) => ({ ...item, quantity: keptQuantity(item) }))
    .filter((item) => item.quantity > 0);
  const pricing = priceEditedOrder(order, keptItems, additions);

  const lines = order.items.map((item) => {
    const kept = keptQuantity(item);
    const netTotal = item.unitPrice * kept - (pricing.discountByItemId.get(item.id) ?? 0);
    return {
      item,
      keptQuantity: kept,
      removedQuantity: item.quantity - kept,
      netTotal,
      difference: netTotal - (item.unitPrice * item.quantity - item.discountAmount),
    };
  });

  return {
    lines,
    pricing,
    difference: pricing.total - order.total,
    hasChanges: additions.items.length > 0 || lines.some((line) => line.removedQuantity > 0),
    isEmpty: pricing.items.length === 0,
  };
}

export function filterReopenableSales(sales: ReopenableSale[], query: string): ReopenableSale[] {
  const text = query.trim().toLowerCase().replace(/^#/, "");
  return sales.filter(
    (sale) => String(sale.ticketNumber).startsWith(text) || (sale.orderName ?? "").toLowerCase().includes(text),
  );
}
