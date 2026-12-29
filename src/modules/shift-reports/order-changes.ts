export interface OrderChangeItem {
  name: string;
  quantity: number;
  modifiers: string[];
}

export interface OrderChange {
  id: string;
  addedItems: OrderChangeItem[];
  removedItems: OrderChangeItem[];
  totalBefore: number;
  totalAfter: number;
  cashChange: number;
  cardChange: number;
  reason: string | null;
  createdAt: Date;
}

export interface OrderChangeLine extends OrderChangeItem {
  productId: string;
  unitPrice: number;
}

export interface OrderItemsDiff {
  addedItems: OrderChangeItem[];
  removedItems: OrderChangeItem[];
}

export const MIN_CHANGE_REASON_LENGTH = 3;

function lineIdentity(line: OrderChangeLine): string {
  return JSON.stringify([line.productId, line.unitPrice, [...line.modifiers].sort()]);
}

function countUnits(lines: OrderChangeLine[]): Map<string, number> {
  const units = new Map<string, number>();
  for (const line of lines) {
    const identity = lineIdentity(line);
    units.set(identity, (units.get(identity) ?? 0) + line.quantity);
  }
  return units;
}

function findExtraUnits(lines: OrderChangeLine[], reference: OrderChangeLine[]): OrderChangeItem[] {
  const referenceUnits = countUnits(reference);
  const lineByIdentity = new Map(lines.map((line) => [lineIdentity(line), line]));

  return [...countUnits(lines)].flatMap(([identity, units]) => {
    const line = lineByIdentity.get(identity);
    const quantity = units - (referenceUnits.get(identity) ?? 0);
    return line && quantity > 0 ? [{ name: line.name, quantity, modifiers: line.modifiers }] : [];
  });
}

export function diffOrderItems(before: OrderChangeLine[], after: OrderChangeLine[]): OrderItemsDiff {
  return { addedItems: findExtraUnits(after, before), removedItems: findExtraUnits(before, after) };
}
