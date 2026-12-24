import { Bike } from "lucide-react";
import { useTranslation } from "react-i18next";

import { AmountList, AmountRow } from "@/components/ui/AmountList";
import { Badge } from "@/components/ui/badge";
import { BarRow } from "@/components/ui/BarRow";
import { HeadlineAmount } from "@/components/ui/HeadlineAmount";
import { Notice } from "@/components/ui/Notice";
import { ReportSection } from "@/components/ui/ReportSection";
import { formatPosCurrency, formatSignedPosCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { useFeatureFlagsStore } from "@/modules/feature-flags";
import { useCategories } from "@/modules/menu";
import { ORDER_CHANNEL, type OrderChannel } from "@/modules/order";
import { classifyCashDifference } from "../lib/shift-cash";
import type { ShiftReport, ShiftReportCategory, ShiftReportPromotion } from "../shift";
import { CASH_DIFFERENCE_DISPLAY } from "./cash-difference-display";
import { CashSummaryRows } from "./CashSummaryRows";

interface ShiftReportViewProps {
  report: ShiftReport;
}

export function ShiftReportView({ report }: ShiftReportViewProps) {
  const { t } = useTranslation("shift");
  const categoriesEnabled = useFeatureFlagsStore((state) => state.flags.categories_enabled ?? false);

  return (
    <div className="@container grid min-w-0 gap-6">
      <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
        <HeadlineAmount label={t("totalSales")} value={formatPosCurrency(report.totalSales)} />
        <div className="flex gap-x-7 @xl:gap-x-10">
          <Metric label={t("totalOrders")} value={report.totalOrders} />
          <Metric label={t("totalItems")} value={report.totalItems} />
        </div>
      </div>

      {report.pendingDeliveries > 0 ? (
        <Notice icon={Bike}>{t("pendingDeliveries", { count: report.pendingDeliveries })}</Notice>
      ) : null}

      <div className="grid items-start gap-5 @xl:grid-cols-2">
        <CashSection report={report} />
        <div className="grid gap-6">
          <PaymentsSection report={report} />
          <ChannelsSection report={report} />
        </div>
      </div>

      {categoriesEnabled && report.salesByCategory.length > 0 ? (
        <CategoriesSection sales={report.salesByCategory} />
      ) : null}

      {report.promotions.length > 0 ? <PromotionsSection promotions={report.promotions} /> : null}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <p className="grid gap-1">
      <span className="text-sm text-text-secondary">{label}</span>{" "}
      <span className="text-[26px] font-semibold leading-none tracking-[-0.02em]">{value}</span>
    </p>
  );
}

interface ShiftReportSectionProps {
  report: ShiftReport;
}

function CashSection({ report }: ShiftReportSectionProps) {
  const { t } = useTranslation("shift");

  return (
    <ReportSection title={t("cashSummary")}>
      <AmountList className="gap-3">
        <CashSummaryRows report={report} showMovements />
        <AmountRow variant="strong" label={t("cashSummaryExpected")} value={formatPosCurrency(report.expectedCash)} />
        {report.countedCash === null ? null : (
          <AmountRow label={t("cashSummaryCounted")} value={formatPosCurrency(report.countedCash)} />
        )}
        {report.cashDifference === null ? null : <DifferenceRow difference={report.cashDifference} />}
      </AmountList>
    </ReportSection>
  );
}

const DIFFERENCE_CLASSES = {
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
};

function DifferenceRow({ difference }: { difference: number }) {
  const { t } = useTranslation("shift");
  const { labelKey, tone } = CASH_DIFFERENCE_DISPLAY[classifyCashDifference(difference)];

  return (
    <AmountRow
      label={
        <span className="flex flex-wrap items-center gap-2">
          {t("cashSummaryDifference")} <Badge variant={tone === "danger" ? "destructive" : tone}>{t(labelKey)}</Badge>
        </span>
      }
      value={formatSignedPosCurrency(difference)}
      valueClassName={cn("font-semibold", DIFFERENCE_CLASSES[tone])}
    />
  );
}

function PaymentsSection({ report }: ShiftReportSectionProps) {
  const { t } = useTranslation("shift");

  return (
    <ReportSection title={t("paymentsSummary")}>
      <AmountList className="gap-3">
        <AmountRow label={t("cashTotal")} value={formatPosCurrency(report.cashTotal)} />
        <AmountRow label={t("cardTotal")} value={formatPosCurrency(report.cardTotal)} />
        {report.platformTotal > 0 ? (
          <AmountRow label={t("platformTotal")} value={formatPosCurrency(report.platformTotal)} />
        ) : null}
      </AmountList>
    </ReportSection>
  );
}

function ChannelsSection({ report }: ShiftReportSectionProps) {
  const { t } = useTranslation(["shift", "order"]);
  const totals: { channel: OrderChannel; amount: number }[] = [
    { channel: ORDER_CHANNEL.LOCAL, amount: report.localTotal },
    { channel: ORDER_CHANNEL.UBER, amount: report.uberTotal },
    { channel: ORDER_CHANNEL.DIDI, amount: report.didiTotal },
  ];

  return (
    <ReportSection title={t("salesByChannel")}>
      <AmountList className="gap-3">
        {totals.map(({ channel, amount }) => (
          <ChannelRows
            key={channel}
            label={t(`order:channels.${channel}`)}
            amount={amount}
            collected={report.deliveryByChannel.find((entry) => entry.channel === channel)}
          />
        ))}
      </AmountList>
    </ReportSection>
  );
}

interface ChannelRowsProps {
  label: string;
  amount: number;
  collected?: ShiftReport["deliveryByChannel"][number];
}

function ChannelRows({ label, amount, collected }: ChannelRowsProps) {
  const { t } = useTranslation("shift");

  return (
    <>
      <AmountRow label={label} value={formatPosCurrency(amount)} />
      {collected && collected.cash > 0 ? (
        <AmountRow variant="detail" label={t("cashTotal")} value={formatPosCurrency(collected.cash)} />
      ) : null}
      {collected && collected.platform > 0 ? (
        <AmountRow variant="detail" label={t("platformTotal")} value={formatPosCurrency(collected.platform)} />
      ) : null}
    </>
  );
}

function CategoriesSection({ sales }: { sales: ShiftReportCategory[] }) {
  const { t } = useTranslation(["shift", "common"]);
  const { data: categories = [] } = useCategories();
  const colorById = new Map(categories.map((category) => [category.id, category.color]));
  const ordered = [...sales].sort((a, b) => b.totalSales - a.totalSales);
  const highestSales = Math.max(ordered[0].totalSales, 1);
  const totalSales = Math.max(
    ordered.reduce((total, category) => total + category.totalSales, 0),
    1,
  );

  return (
    <ReportSection title={t("salesByCategory")}>
      <ul>
        {ordered.map((category) => (
          <BarRow
            key={category.categoryId ?? "uncategorized"}
            leading={
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-[3px] bg-text-dim"
                style={{ backgroundColor: colorById.get(category.categoryId ?? "") ?? undefined }}
              />
            }
            label={category.categoryName ?? t("uncategorizedCategory")}
            share={category.totalSales / highestSales}
            units={t("common:units", { count: category.totalItems })}
            percentage={category.totalSales / totalSales}
            amount={formatPosCurrency(category.totalSales)}
          />
        ))}
      </ul>
    </ReportSection>
  );
}

function PromotionsSection({ promotions }: { promotions: ShiftReportPromotion[] }) {
  const { t } = useTranslation("shift");

  return (
    <ReportSection title={t("promotions.title")} detail={t("promotions.hint")}>
      <AmountList className="gap-3">
        {promotions.map((promotion) => (
          <AmountRow
            key={promotion.promotionId ?? `${promotion.kind}:${promotion.name}`}
            label={
              <>
                {promotion.name}{" "}
                <span className="text-xs text-text-dim">
                  {t("promotions.timesApplied", { count: promotion.timesApplied })}
                </span>
              </>
            }
            value={formatSignedPosCurrency(-promotion.discountTotal)}
            valueClassName="text-success"
          />
        ))}
      </AmountList>
    </ReportSection>
  );
}
