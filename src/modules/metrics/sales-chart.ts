const HOURS_PER_DAY = 24;
const MAX_GRID_LINES = 4;
const MIN_STEP = 5_000;
const STEP_MULTIPLES = [1, 2, 2.5, 5];

export interface ChartScale {
  top: number;
  ticks: number[];
}

function niceSteps(): number[] {
  return Array.from({ length: 12 }, (_, exponent) => STEP_MULTIPLES.map((multiple) => multiple * 10 ** exponent))
    .flat()
    .filter((step) => step >= MIN_STEP);
}

export function chartScale(maximum: number): ChartScale {
  const steps = niceSteps();
  const step = steps.find((candidate) => Math.ceil(maximum / candidate) <= MAX_GRID_LINES) ?? steps[steps.length - 1];
  const lines = Math.max(1, Math.ceil(maximum / step));
  return { top: lines * step, ticks: Array.from({ length: lines + 1 }, (_, line) => line * step) };
}

export interface HourSales {
  hour: number;
  sales: number;
}

export function activeHours(hourlySales: readonly number[]): HourSales[] {
  const hours = hourlySales.map((sales, hour) => ({ hour, sales }));
  const soldHours = hours.filter(({ sales }) => sales > 0).map(({ hour }) => hour);
  if (soldHours.length === 0) return [];
  return hours.slice(soldHours[0], soldHours[soldHours.length - 1] + 1);
}

export function formatHour(hour: number): string {
  return `${hour % HOURS_PER_DAY}:00`;
}

function startsWithDay(locale: string, date: Date): boolean {
  const [firstPart] = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" }).formatToParts(date);
  return firstPart.type === "day";
}

export function describeDateRange(
  firstDay: Date,
  lastDay: Date,
  now: Date,
  locale: string,
): { from: string; to: string | null } {
  const isSameYear = firstDay.getFullYear() === lastDay.getFullYear();
  const isCurrentYear = lastDay.getFullYear() === now.getFullYear();
  const formatDate = (date: Date, hasYear: boolean) =>
    date.toLocaleDateString(locale, { day: "numeric", month: "long", year: hasYear ? "numeric" : undefined });
  const to = formatDate(lastDay, !isSameYear || !isCurrentYear);

  if (firstDay.toDateString() === lastDay.toDateString()) {
    const weekday = firstDay.toLocaleDateString(locale, { weekday: "long" });
    return { from: startsWithDay(locale, firstDay) ? `${weekday} ${to}` : `${weekday}, ${to}`, to: null };
  }

  const isSameMonth = isSameYear && firstDay.getMonth() === lastDay.getMonth();
  if (isSameMonth && startsWithDay(locale, firstDay)) return { from: String(firstDay.getDate()), to };
  return { from: formatDate(firstDay, !isSameYear), to };
}
