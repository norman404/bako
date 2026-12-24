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

function formatDay(date: Date, locale: string): string {
  return date.toLocaleDateString(locale, { day: "numeric", month: "long" });
}

export function describeShiftPeriod(openedAt: Date, closedAt: Date, locale: string): ShiftPeriod {
  const weekday = openedAt.toLocaleDateString(locale, { weekday: "long" });
  const closingTime = formatTime(closedAt, locale);
  return {
    weekday: weekday.charAt(0).toLocaleUpperCase(locale) + weekday.slice(1),
    day: formatDay(openedAt, locale),
    start: formatTime(openedAt, locale),
    end: isSameDay(openedAt, closedAt) ? closingTime : `${formatDay(closedAt, locale)}, ${closingTime}`,
  };
}
