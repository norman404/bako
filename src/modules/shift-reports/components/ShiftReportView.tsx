import type { ReactNode } from "react";
import { Bike } from "lucide-react";
import { useTranslation } from "react-i18next";

import { AmountList, AmountRow } from "@/components/ui/AmountList";
import { Badge } from "@/components/ui/badge";
import { HeadlineAmount } from "@/components/ui/HeadlineAmount";
import { Notice } from "@/components/ui/Notice";
import { formatPosCurrency, formatSignedPosCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { useFeatureFlagsStore } from "@/modules/feature-flags";
import { useCategories } from "@/modules/menu";
import { ORDER_CHANNEL, type OrderChannel } from "@/modules/order";
import { useSettingsStore } from "@/modules/settings";
import { classifyCashDifference } from "../lib/shift-cash";
import { sortShiftList } from "../list-order";
import type { ShiftReport, ShiftReportCategory, ShiftReportOrder, ShiftReportPromotion } from "../shift";
import { CASH_DIFFERENCE_DISPLAY } from "./cash-difference-display";
import { CashSummaryRows } from "./CashSummaryRows";
import { SalesList } from "./SalesList";

interface ShiftReportViewProps {
  report: ShiftReport;
  onReprintOrder?: (order: ShiftReportOrder) => void;
  onEditOrder?: (order: ShiftReportOrder) => void;
  onVoidOrder?: (order: ShiftReportOrder) => void;
  onReprintCommand?: (order: ShiftReportOrder) => void;
}

export function ShiftReportView({ report, ...orderActions }: ShiftReportViewProps) {
  const { t } = useTranslation("shift");
  const shiftListOrder = useSettingsStore((state) => state.shiftListOrder);
  const categoriesEnabled = useFeatureFlagsStore((state) => state.flags.categories_enabled ?? false);
  const orders = sortShiftList(report.orders, (order) => order.createdAt, shiftListOrder);

  return (
    <div className="grid min-w-0 gap-6">
      <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
        <HeadlineAmount label={t("totalSales")} value={formatPosCurrency(report.totalSales)} />
        <Metric label={t("totalOrders")} value={report.totalOrders} />
        <Metric label={t("totalItems")} value={report.totalItems} />
      </div>

      {report.pendingDeliveries > 0 ? (
        <Notice icon={Bike}>{t("pendingDeliveries", { count: report.pendingDeliveries })}</Notice>
      ) : null}

      <div className="grid grid-cols-2 items-start gap-5">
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

      <SalesList orders={orders} {...orderActions} />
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

interface ReportSectionProps {
  title: string;
  detail?: string;
  children: ReactNode;
}

function ReportSection({ title, detail, children }: ReportSectionProps) {
  return (
    <section className="grid min-w-0 gap-2.5">
      <header className="flex items-baseline justify-between gap-3">
        <h3 className="text-base font-semibold">{title}</h3>
        {detail ? <span className="text-xs text-text-dim">{detail}</span> : null}
      </header>
      <div className="rounded-card bg-tile px-4 py-3">{children}</div>
    </section>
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
  const { t } = useTranslation("shift");
  const { data: categories = [] } = useCategories();
  const colorById = new Map(categories.map((category) => [category.id, category.color]));
  const ordered = [...sales].sort((a, b) => b.totalSales - a.totalSales);
  const highestSales = Math.max(ordered[0].totalSales, 1);

  return (
    <ReportSection title={t("salesByCategory")}>
      <ul className="grid gap-3">
        {ordered.map((category) => (
          <li
            key={category.categoryId ?? "uncategorized"}
            className="grid grid-cols-[10px_minmax(0,116px)_minmax(0,1fr)_32px_auto] items-center gap-x-3"
          >
            <span
              aria-hidden="true"
              className="size-2.5 rounded-[3px] bg-text-dim"
              style={{ backgroundColor: colorById.get(category.categoryId ?? "") ?? undefined }}
            />
            <span className="[overflow-wrap:anywhere]">{category.categoryName ?? t("uncategorizedCategory")}</span>{" "}
            <span
              aria-hidden="true"
              className="h-2 min-w-1 rounded-r-full bg-text-dim"
              style={{ width: `${(category.totalSales / highestSales) * 100}%` }}
            />
            <span className="text-right text-sm text-text-secondary">{category.totalItems}</span>{" "}
            <span className="min-w-21 text-right font-semibold">{formatPosCurrency(category.totalSales)}</span>
          </li>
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
