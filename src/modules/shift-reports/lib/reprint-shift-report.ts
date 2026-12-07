import { ResultAsync, okAsync } from "neverthrow";
import { invoke } from "@tauri-apps/api/core";

import type { Printer } from "@/modules/printer";
import type { ShiftReport } from "../shift";
import { formatPosCurrency } from "@/lib/currency";

const UBER_EATS_LABEL = "Uber Eats";
const DIDI_LABEL = "DiDi";

export interface ReprintShiftReportLabels {
  title: string;
  openedAt: string;
  closedAt: string;
  orders: string;
  items: string;
  pendingDeliveries: string;
  voidedOrders: string;
  totalSales: string;
  paymentsTitle: string;
  cash: string;
  card: string;
  platform: string;
  channelsTitle: string;
  local: string;
  cashSummaryTitle: string;
  openingCash: string;
  cashSales: string;
  cashIncome: string;
  cashExpense: string;
  expectedCash: string;
  countedCash: string;
  difference: string;
  differenceZero: string;
  differencePositive: string;
  differenceNegative: string;
}

export interface ShiftReportPrintRow {
  label: string;
  value: string;
  emphasis: boolean;
}

export interface ShiftReportPrintSection {
  heading: string | null;
  rows: ShiftReportPrintRow[];
}

export interface PrintShiftReportPayload {
  printerType: string;
  printerAddress: string;
  title: string;
  sections: ShiftReportPrintSection[];
}

function row(label: string, value: string, emphasis = false): ShiftReportPrintRow {
  return { label, value, emphasis };
}

function formatPrintDateTime(date: Date, locale: string): string {
  const day = new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
  const time = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
  return `${day} ${time}`;
}

function formatCashDifference(cents: number): string {
  if (cents > 0) return `+${formatPosCurrency(cents)}`;
  if (cents < 0) return `-${formatPosCurrency(Math.abs(cents))}`;
  return formatPosCurrency(0);
}

function cashDifferenceVerdict(cents: number, labels: ReprintShiftReportLabels): string {
  if (cents > 0) return labels.differencePositive;
  if (cents < 0) return labels.differenceNegative;
  return labels.differenceZero;
}

function buildPeriodSection(
  report: ShiftReport,
  labels: ReprintShiftReportLabels,
  locale: string,
): ShiftReportPrintSection {
  return {
    heading: null,
    rows: [
      row(labels.openedAt, formatPrintDateTime(report.openedAt, locale)),
      ...(report.closedAt ? [row(labels.closedAt, formatPrintDateTime(report.closedAt, locale))] : []),
    ],
  };
}

function buildSalesSection(report: ShiftReport, labels: ReprintShiftReportLabels): ShiftReportPrintSection {
  const voidedOrders = report.orders.filter((order) => order.isVoided).length;

  return {
    heading: null,
    rows: [
      row(labels.orders, String(report.totalOrders)),
      row(labels.items, String(report.totalItems)),
      ...(report.pendingDeliveries > 0
        ? [row(labels.pendingDeliveries, String(report.pendingDeliveries))]
        : []),
      ...(voidedOrders > 0 ? [row(labels.voidedOrders, String(voidedOrders))] : []),
      row(labels.totalSales, formatPosCurrency(report.totalSales), true),
    ],
  };
}

function buildPaymentsSection(report: ShiftReport, labels: ReprintShiftReportLabels): ShiftReportPrintSection {
  return {
    heading: labels.paymentsTitle,
    rows: [
      row(labels.cash, formatPosCurrency(report.cashTotal)),
      row(labels.card, formatPosCurrency(report.cardTotal)),
      ...(report.platformTotal > 0 ? [row(labels.platform, formatPosCurrency(report.platformTotal))] : []),
    ],
  };
}

function buildChannelSections(report: ShiftReport, labels: ReprintShiftReportLabels): ShiftReportPrintSection[] {
  if (report.uberTotal + report.didiTotal <= 0) return [];

  return [
    {
      heading: labels.channelsTitle,
      rows: [
        row(labels.local, formatPosCurrency(report.localTotal)),
        ...(report.uberTotal > 0 ? [row(UBER_EATS_LABEL, formatPosCurrency(report.uberTotal))] : []),
        ...(report.didiTotal > 0 ? [row(DIDI_LABEL, formatPosCurrency(report.didiTotal))] : []),
      ],
    },
  ];
}

function buildCashSection(report: ShiftReport, labels: ReprintShiftReportLabels): ShiftReportPrintSection {
  return {
    heading: labels.cashSummaryTitle,
    rows: [
      row(labels.openingCash, formatPosCurrency(report.openingCash)),
      row(labels.cashSales, `+${formatPosCurrency(report.cashTotal)}`),
      ...(report.cashMovementsIn > 0
        ? [row(labels.cashIncome, `+${formatPosCurrency(report.cashMovementsIn)}`)]
        : []),
      ...(report.cashMovementsOut > 0
        ? [row(labels.cashExpense, `-${formatPosCurrency(report.cashMovementsOut)}`)]
        : []),
      row(labels.expectedCash, formatPosCurrency(report.expectedCash), true),
      ...(report.countedCash !== null ? [row(labels.countedCash, formatPosCurrency(report.countedCash))] : []),
      ...(report.cashDifference !== null
        ? [
            row(
              `${labels.difference} (${cashDifferenceVerdict(report.cashDifference, labels)})`,
              formatCashDifference(report.cashDifference),
              true,
            ),
          ]
        : []),
    ],
  };
}

export function buildShiftReportPrintPayload(
  report: ShiftReport,
  printer: Pick<Printer, "type" | "address">,
  labels: ReprintShiftReportLabels,
  locale: string,
): PrintShiftReportPayload {
  return {
    printerType: printer.type,
    printerAddress: printer.address,
    title: labels.title,
    sections: [
      buildPeriodSection(report, labels, locale),
      buildSalesSection(report, labels),
      buildPaymentsSection(report, labels),
      ...buildChannelSections(report, labels),
      buildCashSection(report, labels),
    ],
  };
}

export function reprintShiftReport(
  report: ShiftReport,
  printer: Printer | null,
  labels: ReprintShiftReportLabels,
  locale: string,
): ResultAsync<void, Error> {
  if (!printer) {
    return okAsync(undefined);
  }

  const payload = buildShiftReportPrintPayload(report, printer, labels, locale);

  const invokeAsync = async (): Promise<void> => {
    await invoke("print_shift_report", { input: payload });
  };

  return ResultAsync.fromPromise(invokeAsync(), (error) => {
    if (error instanceof Error) return error;
    return new Error(String(error));
  });
}
