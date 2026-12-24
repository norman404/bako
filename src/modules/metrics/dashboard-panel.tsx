import { BarChart3, RefreshCw, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { BarRow } from "@/components/ui/BarRow";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/FieldError";
import { HeadlineAmount } from "@/components/ui/HeadlineAmount";
import { InlineField } from "@/components/ui/InlineField";
import { PaneHeader } from "@/components/ui/PaneHeader";
import { PaneMessage } from "@/components/ui/PaneMessage";
import { ReportSection } from "@/components/ui/ReportSection";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { formatPosCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { useFeatureFlagsStore } from "@/modules/feature-flags";
import { CategoryMark, useCategories, useProducts } from "@/modules/menu";

import type { PaymentMetric, ProductMetric, SalesMetrics, SalesSeriesPoint } from "./metrics";
import { activeHours, describeDateRange, formatHour } from "./sales-chart";
import { SalesBarChart, type ChartBar } from "./SalesBarChart";
import { useSalesMetrics } from "./use-sales-metrics";

const MILLISECONDS_PER_DAY = 86_400_000;
const TOP_PRODUCTS = 5;
const MAX_DAYS_WITH_WEEKDAY = 8;

const PERIOD = {
  DAY: "day",
  WEEK: "week",
  MONTH: "month",
  CUSTOM: "custom",
} as const;

type Period = (typeof PERIOD)[keyof typeof PERIOD];

const GRANULARITY = {
  DAY: "day",
  HOUR: "hour",
} as const;

type Granularity = (typeof GRANULARITY)[keyof typeof GRANULARITY];

interface InputRange {
  start: string;
  end: string;
}

interface DateRange {
  start: Date;
  end: Date;
}

function toInputDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseInputDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function periodRange(period: Exclude<Period, "custom">): DateRange {
  const today = startOfToday();
  const end = addDays(today, 1);
  if (period === PERIOD.WEEK) return { start: addDays(today, -6), end };
  if (period === PERIOD.MONTH) return { start: new Date(today.getFullYear(), today.getMonth(), 1), end };
  return { start: today, end };
}

function customDateRange(range: InputRange): DateRange {
  return { start: parseInputDate(range.start), end: addDays(parseInputDate(range.end), 1) };
}

function initialCustomRange(): InputRange {
  return { start: toInputDate(periodRange(PERIOD.WEEK).start), end: toInputDate(startOfToday()) };
}

function countDays({ start, end }: DateRange): number {
  return Math.round((end.getTime() - start.getTime()) / MILLISECONDS_PER_DAY);
}

export function DashboardPanel() {
  const { t } = useTranslation("admin");
  const [period, setPeriod] = useState<Period>(PERIOD.WEEK);
  const [customRange, setCustomRange] = useState(initialCustomRange);

  const range = period === PERIOD.CUSTOM ? customDateRange(customRange) : periodRange(period);
  const isInvalid = !(range.start.getTime() < range.end.getTime());
  const { data, isError, isFetching, refetch } = useSalesMetrics(range.start, range.end, !isInvalid);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-surface-raised">
      <PaneHeader title={t("dashboard.title")} className="px-5 wide:px-6">
        <SegmentedControl
          ariaLabel={t("dashboard.period.ariaLabel")}
          activeValue={period}
          onSelect={(value) => setPeriod(value as Period)}
          options={Object.values(PERIOD).map((value) => ({ value, label: t(`dashboard.period.${value}`) }))}
          className="ml-auto"
        />
        <Button variant="secondary" size="medium" disabled={isFetching || isInvalid} onClick={() => void refetch()}>
          <RefreshCw
            className={cn("size-[18px]", isFetching && "animate-spin motion-reduce:animate-none")}
            aria-hidden="true"
          />
          {t("dashboard.refresh")}
        </Button>
      </PaneHeader>

      <div className="scrollbar-thin @container relative flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-5 pb-6 pt-1 wide:px-6">
        {period === PERIOD.CUSTOM ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <div className="w-60">
              <InlineField
                type="date"
                label={t("dashboard.period.from")}
                value={customRange.start}
                max={customRange.end}
                onChange={(event) => setCustomRange({ ...customRange, start: event.currentTarget.value })}
              />
            </div>
            <div className="w-60">
              <InlineField
                type="date"
                label={t("dashboard.period.to")}
                value={customRange.end}
                min={customRange.start}
                onChange={(event) => setCustomRange({ ...customRange, end: event.currentTarget.value })}
              />
            </div>
            <FieldError message={isInvalid ? t("dashboard.error.invalidRange") : null} />
          </div>
        ) : null}
        {isInvalid ? null : isError ? (
          <PaneMessage icon={TriangleAlert} message={t("dashboard.error.load")} />
        ) : data ? (
          <SalesOverview metrics={data} range={range} />
        ) : (
          <OverviewSkeleton />
        )}
      </div>
    </div>
  );
}

function OverviewSkeleton() {
  const { t } = useTranslation("common");

  return (
    <div role="status" aria-label={t("loading")} className="grid gap-5 *:animate-pulse *:rounded-card *:bg-tile motion-reduce:*:animate-none">
      <span className="h-16 w-60" />
      <span className="h-90" />
      <span className="h-50" />
    </div>
  );
}

interface SalesOverviewProps {
  metrics: SalesMetrics;
  range: DateRange;
}

function SalesOverview({ metrics, range }: SalesOverviewProps) {
  const { t, i18n } = useTranslation("admin");
  const { from, to } = describeDateRange(range.start, addDays(range.end, -1), new Date(), i18n.language);

  return (
    <>
      <HeadlineAmount
        label={to === null ? t("dashboard.salesOnDay", { day: from }) : t("dashboard.salesInRange", { from, to })}
        value={formatPosCurrency(metrics.sales)}
      />
      {metrics.sales === 0 ? (
        <div className="flex rounded-card bg-tile">
          <PaneMessage icon={BarChart3} message={t("dashboard.empty")} />
        </div>
      ) : (
        <>
          <SalesOverTime metrics={metrics} isSingleDay={countDays(range) <= 1} />
          <div className="grid items-start gap-5 @4xl:grid-cols-2">
            {metrics.products.length > 0 ? <TopProducts products={metrics.products.slice(0, TOP_PRODUCTS)} /> : null}
            {metrics.payments.length > 0 ? <PaymentMethods payments={metrics.payments} /> : null}
          </div>
        </>
      )}
    </>
  );
}

function toDayBars(series: SalesSeriesPoint[], locale: string): ChartBar[] {
  const hasWeekday = series.length <= MAX_DAYS_WITH_WEEKDAY;
  return series.map(({ date, sales }) => {
    const day = parseInputDate(date);
    const dayNumber = String(day.getDate());
    return {
      id: date,
      sales,
      shortLabel: hasWeekday ? `${day.toLocaleDateString(locale, { weekday: "short" })} ${dayNumber}` : dayNumber,
      longLabel: day.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" }),
    };
  });
}

function toHourBars(hourlySales: number[]): ChartBar[] {
  return activeHours(hourlySales).map(({ hour, sales }) => ({
    id: String(hour),
    sales,
    shortLabel: formatHour(hour),
    longLabel: `${formatHour(hour)} – ${formatHour(hour + 1)}`,
  }));
}

interface SalesOverTimeProps {
  metrics: SalesMetrics;
  isSingleDay: boolean;
}

function SalesOverTime({ metrics, isSingleDay }: SalesOverTimeProps) {
  const { t, i18n } = useTranslation("admin");
  const [granularity, setGranularity] = useState<Granularity>(GRANULARITY.DAY);
  const isHourly = isSingleDay || granularity === GRANULARITY.HOUR;

  return (
    <section className="grid gap-2">
      <header className="flex min-h-11 flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold">{t("dashboard.chart.title")}</h2>
        {isSingleDay ? null : (
          <SegmentedControl
            ariaLabel={t("dashboard.chart.granularityAriaLabel")}
            activeValue={granularity}
            onSelect={(value) => setGranularity(value as Granularity)}
            options={[
              { value: GRANULARITY.DAY, label: t("dashboard.chart.byDay") },
              { value: GRANULARITY.HOUR, label: t("dashboard.chart.byHour") },
            ]}
          />
        )}
      </header>
      <div className="rounded-card bg-tile px-4 pt-3">
        <SalesBarChart
          bars={isHourly ? toHourBars(metrics.hourlySales) : toDayBars(metrics.series, i18n.language)}
          caption={t("dashboard.chart.title")}
          labelHeader={t(isHourly ? "dashboard.chart.byHour" : "dashboard.chart.byDay")}
          salesHeader={t("dashboard.sales")}
        />
      </div>
    </section>
  );
}

function TopProducts({ products }: { products: ProductMetric[] }) {
  const { t } = useTranslation(["admin", "common"]);
  const categoriesEnabled = useFeatureFlagsStore((state) => state.flags.categories_enabled ?? false);
  const { data: catalogProducts = [] } = useProducts();
  const { data: categories = [] } = useCategories();
  const highestSales = Math.max(products[0].sales, 1);

  function findCategory(productId: string) {
    const categoryId = catalogProducts.find((product) => product.id === productId)?.categoryId;
    const category = categories.find((candidate) => candidate.id === categoryId);
    return { name: category?.name, color: category?.color };
  }

  return (
    <ReportSection title={t("dashboard.products.title")} detail={t("dashboard.products.localOnly")}>
      <ol>
        {products.map((product) => (
          <BarRow
            key={product.productId}
            leading={categoriesEnabled ? <CategoryMark {...findCategory(product.productId)} /> : null}
            label={product.productName}
            share={product.sales / highestSales}
            units={t("common:units", { count: product.items })}
            amount={formatPosCurrency(product.sales)}
          />
        ))}
      </ol>
    </ReportSection>
  );
}

function PaymentMethods({ payments }: { payments: PaymentMetric[] }) {
  const { t } = useTranslation("admin");

  return (
    <ReportSection title={t("dashboard.payments.title")}>
      <ul>
        {payments.map((payment) => (
          <BarRow
            key={payment.method}
            label={t(`dashboard.payments.${payment.method}`, { defaultValue: payment.method })}
            share={payment.percentage}
            percentage={payment.percentage}
            amount={formatPosCurrency(payment.amount)}
          />
        ))}
      </ul>
    </ReportSection>
  );
}
