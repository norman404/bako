import type { TFunction } from "i18next";

import type { ReprintShiftReportLabels } from "./reprint-shift-report";

export function getShiftReportLabels(t: TFunction): ReprintShiftReportLabels {
  return {
    title: t("shift:reportTitle"),
    openedAt: t("shift:openedAt"),
    closedAt: t("shift:closedAt"),
    orders: t("shift:totalOrders"),
    items: t("shift:totalItems"),
    pendingDeliveries: t("shift:deliveryPending"),
    voidedOrders: t("shift:filterVoided"),
    totalSales: t("shift:totalSales"),
    paymentsTitle: t("shift:paymentsSummary"),
    cash: t("shift:cashTotal"),
    card: t("shift:cardTotal"),
    platform: t("shift:platformTotal"),
    channelsTitle: t("shift:salesByChannel"),
    local: t("shift:localSales"),
    cashSummaryTitle: t("shift:cashSummary"),
    openingCash: t("shift:cashSummaryOpening"),
    cashSales: t("shift:cashSummarySales"),
    cashIncome: t("shift:cashSummaryIncome"),
    cashExpense: t("shift:cashSummaryExpense"),
    expectedCash: t("shift:cashSummaryExpected"),
    countedCash: t("shift:cashSummaryCounted"),
    difference: t("shift:cashSummaryDifference"),
    differenceZero: t("shift:cashDifferenceZero"),
    differencePositive: t("shift:cashDifferencePositive"),
    differenceNegative: t("shift:cashDifferenceNegative"),
  };
}
