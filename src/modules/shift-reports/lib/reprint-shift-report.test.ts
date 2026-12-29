import { describe, expect, it } from "vitest";

import { ORDER_CHANNEL } from "@/modules/order";
import type { Printer } from "@/modules/printer";
import type { ShiftReport, ShiftReportOrder } from "../shift";
import {
  buildShiftReportPrintPayload,
  type PrintShiftReportPayload,
  type ReprintShiftReportLabels,
} from "./reprint-shift-report";

const PRINTER = {
  type: "usb",
  address: "04b8:0e15",
} satisfies Pick<Printer, "type" | "address">;

const LOCALE = "es-MX";

const LABELS: ReprintShiftReportLabels = {
  title: "Reporte de turno",
  openedAt: "Inicio",
  closedAt: "Cierre",
  orders: "Órdenes",
  items: "Productos vendidos",
  pendingDeliveries: "Delivery pendiente",
  voidedOrders: "Anuladas",
  totalSales: "Total vendido",
  paymentsTitle: "Formas de pago",
  cash: "Efectivo",
  card: "Tarjeta",
  platform: "Pagado en app",
  channelsTitle: "Ventas por origen",
  local: "Local",
  cashSummaryTitle: "Resumen de efectivo",
  openingCash: "Efectivo inicial",
  cashSales: "Ventas en efectivo",
  cashIncome: "Entradas",
  cashExpense: "Salidas",
  expectedCash: "Esperado",
  countedCash: "Contado",
  difference: "Diferencia",
  differenceZero: "Cuadra perfecto",
  differencePositive: "Sobrante",
  differenceNegative: "Faltante",
};

function createOrder(overrides: Partial<ShiftReportOrder> = {}): ShiftReportOrder {
  return {
    orderId: "order-1",
    channel: ORDER_CHANNEL.LOCAL,
    deliveryReference: null,
    isPending: false,
    canModify: false,
    orderName: null,
    ticketNumber: 1,
    createdAt: new Date(2026, 7, 1, 9, 0),
    total: 50_000,
    payments: [{ method: "cash", amount: 50_000, cashReceived: 50_000 }],
    itemCount: 3,
    items: [],
    changes: [],
    isVoided: false,
    ...overrides,
  };
}

const CLOSED_LOCAL_SHIFT: ShiftReport = {
  shiftId: "shift-1",
  openedAt: new Date(2026, 7, 1, 8, 0),
  closedAt: new Date(2026, 7, 1, 16, 30),
  totalOrders: 2,
  totalItems: 6,
  totalSales: 68_000,
  cashTotal: 50_000,
  cardTotal: 18_000,
  platformTotal: 0,
  localTotal: 68_000,
  uberTotal: 0,
  didiTotal: 0,
  deliveryByChannel: [],
  pendingDeliveries: 0,
  orders: [
    createOrder({ orderId: "order-1", ticketNumber: 1, total: 50_000 }),
    createOrder({ orderId: "order-2", ticketNumber: 2, total: 18_000 }),
  ],
  salesByCategory: [{ categoryId: "food", categoryName: "Comida", totalItems: 6, totalSales: 68_000 }],
  promotions: [{ promotionId: "p1", kind: "nxm", name: "2x1 Latte", timesApplied: 3, discountTotal: 15_000 }],
  openingCash: 10_000,
  cashMovementsIn: 0,
  cashMovementsOut: 0,
  expectedCash: 60_000,
  countedCash: 60_000,
  cashDifference: 0,
  cashMovements: [],
};

function sectionLines(payload: PrintShiftReportPayload): string[][] {
  return payload.sections.map((section) => section.rows.map((row) => `${row.label} | ${row.value}`));
}

function sectionHeadings(payload: PrintShiftReportPayload): Array<string | null> {
  return payload.sections.map((section) => section.heading);
}

describe("buildShiftReportPrintPayload", () => {
  // CASE: A closed local shift with orders, promotions and category totals is reprinted.
  // VALIDATES: The cut prints only period, totals, payment methods and cash summary, with 24 h dates and no order, promotion or category rows.
  it("should print only the summary sections when the shift has no deliveries", () => {
    // Arrange
    const report = CLOSED_LOCAL_SHIFT;

    // Act
    const payload = buildShiftReportPrintPayload(report, PRINTER, LABELS, LOCALE);

    // Assert
    expect(payload.title).toBe("Reporte de turno");
    expect(sectionHeadings(payload)).toEqual([null, null, "Formas de pago", "Resumen de efectivo"]);
    expect(sectionLines(payload)).toEqual([
      ["Inicio | 01/08/2026 08:00", "Cierre | 01/08/2026 16:30"],
      ["Órdenes | 2", "Productos vendidos | 6", "Total vendido | $680.00"],
      ["Efectivo | $500.00", "Tarjeta | $180.00"],
      [
        "Efectivo inicial | $100.00",
        "Ventas en efectivo | +$500.00",
        "Esperado | $600.00",
        "Contado | $600.00",
        "Diferencia (Cuadra perfecto) | $0.00",
      ],
    ]);
  });

  // CASE: A shift mixes local sales with an Uber Eats sale paid in the app, a pending delivery and a voided order.
  // VALIDATES: Sales by source lists only channels with sales, without the per-channel payment breakdown, and the counts appear.
  it("should print sales by source and delivery counts when the shift has deliveries", () => {
    // Arrange
    const report: ShiftReport = {
      ...CLOSED_LOCAL_SHIFT,
      totalSales: 80_000,
      cashTotal: 30_000,
      cardTotal: 0,
      platformTotal: 50_000,
      localTotal: 30_000,
      uberTotal: 50_000,
      deliveryByChannel: [{ channel: ORDER_CHANNEL.UBER, cash: 0, platform: 50_000 }],
      pendingDeliveries: 1,
      orders: [
        createOrder({ orderId: "order-1", ticketNumber: 1, total: 30_000 }),
        createOrder({ orderId: "order-2", ticketNumber: 2, channel: ORDER_CHANNEL.UBER, total: 50_000 }),
        createOrder({ orderId: "order-3", ticketNumber: 3, isVoided: true }),
      ],
    };

    // Act
    const payload = buildShiftReportPrintPayload(report, PRINTER, LABELS, LOCALE);

    // Assert
    const lines = sectionLines(payload);
    expect(sectionHeadings(payload)).toEqual([
      null,
      null,
      "Formas de pago",
      "Ventas por origen",
      "Resumen de efectivo",
    ]);
    expect(lines[1]).toEqual([
      "Órdenes | 2",
      "Productos vendidos | 6",
      "Delivery pendiente | 1",
      "Anuladas | 1",
      "Total vendido | $800.00",
    ]);
    expect(lines[2]).toEqual(["Efectivo | $300.00", "Tarjeta | $0.00", "Pagado en app | $500.00"]);
    expect(lines[3]).toEqual(["Local | $300.00", "Uber Eats | $500.00"]);
    expect(lines.flat().some((line) => line.includes("·"))).toBe(false);
  });

  // CASE: The cashier counted less cash than expected after registering an income and an expense.
  // VALIDATES: Movements print with their sign and the difference is flagged as a shortage in bold.
  it("should flag a shortage when counted cash is below the expected cash", () => {
    // Arrange
    const report: ShiftReport = {
      ...CLOSED_LOCAL_SHIFT,
      cashMovementsIn: 5_000,
      cashMovementsOut: 2_000,
      expectedCash: 63_000,
      countedCash: 62_000,
      cashDifference: -1_000,
    };

    // Act
    const payload = buildShiftReportPrintPayload(report, PRINTER, LABELS, LOCALE);

    // Assert
    const cashSection = payload.sections[payload.sections.length - 1];
    expect(cashSection?.rows.map((row) => `${row.label} | ${row.value}`)).toEqual([
      "Efectivo inicial | $100.00",
      "Ventas en efectivo | +$500.00",
      "Entradas | +$50.00",
      "Salidas | -$20.00",
      "Esperado | $630.00",
      "Contado | $620.00",
      "Diferencia (Faltante) | -$10.00",
    ]);
    expect(cashSection?.rows[cashSection.rows.length - 1]?.emphasis).toBe(true);
  });

  // CASE: The cashier counted more cash than expected.
  // VALIDATES: The difference is flagged as a surplus with a plus sign.
  it("should flag a surplus when counted cash is above the expected cash", () => {
    // Arrange
    const report: ShiftReport = { ...CLOSED_LOCAL_SHIFT, countedCash: 60_500, cashDifference: 500 };

    // Act
    const payload = buildShiftReportPrintPayload(report, PRINTER, LABELS, LOCALE);

    // Assert
    const cashSection = payload.sections[payload.sections.length - 1];
    const differenceRow = cashSection?.rows[cashSection.rows.length - 1];
    expect(differenceRow).toEqual({ label: "Diferencia (Sobrante)", value: "+$5.00", emphasis: true });
  });

  // CASE: The report of a shift that is still open is printed before the cash count.
  // VALIDATES: No close time, counted cash or difference rows are printed.
  it("should omit closing rows when the shift is still active", () => {
    // Arrange
    const report: ShiftReport = { ...CLOSED_LOCAL_SHIFT, closedAt: null, countedCash: null, cashDifference: null };

    // Act
    const payload = buildShiftReportPrintPayload(report, PRINTER, LABELS, LOCALE);

    // Assert
    const lines = sectionLines(payload);
    expect(lines[0]).toEqual(["Inicio | 01/08/2026 08:00"]);
    expect(lines[lines.length - 1]).toEqual([
      "Efectivo inicial | $100.00",
      "Ventas en efectivo | +$500.00",
      "Esperado | $600.00",
    ]);
  });
});
