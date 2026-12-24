export interface ShiftPeriod {
  weekday: string;
  day: string;
  start: string;
  end: string;
}

function formatTime(date: Date, locale: string): string {
  return date.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
}

function isSameDay(first: Date, second: Date): boolean {
  return first.toDateString() === second.toDateString();
}

export function formatOrderMoment(createdAt: Date, now: Date, locale: string): string {
  const time = formatTime(createdAt, locale);
  if (isSameDay(createdAt, now)) return time;
  return `${createdAt.toLocaleDateString(locale, { day: "numeric", month: "short" })}, ${time}`;
}

const DAY_WIDTH = {
  long: { weekday: "long", month: "long" },
  short: { weekday: "short", month: "short" },
} as const;

export function describeShiftDay(
  openedAt: Date,
  now: Date,
  locale: string,
  width: keyof typeof DAY_WIDTH = "long",
): Pick<ShiftPeriod, "weekday" | "day"> {
  const { weekday, month } = DAY_WIDTH[width];
  const weekdayName = openedAt.toLocaleDateString(locale, { weekday });
  const year = openedAt.getFullYear() === now.getFullYear() ? undefined : "numeric";
  return {
    weekday: weekdayName.charAt(0).toLocaleUpperCase(locale) + weekdayName.slice(1),
    day: openedAt.toLocaleDateString(locale, { day: "numeric", month, year }),
  };
}

export function describeShiftHours(
  openedAt: Date,
  closedAt: Date | null,
  locale: string,
): { start: string; end: string | null } {
  const start = formatTime(openedAt, locale);
  if (closedAt === null) return { start, end: null };
  const closingTime = formatTime(closedAt, locale);
  if (isSameDay(openedAt, closedAt)) return { start, end: closingTime };
  const closingDay = closedAt.toLocaleDateString(locale, { day: "numeric", month: "long" });
  return { start, end: `${closingDay}, ${closingTime}` };
}
