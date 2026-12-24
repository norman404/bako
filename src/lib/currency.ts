import { useSettingsStore } from "@/modules/settings";

const formatterCache = new Map<string, Intl.NumberFormat>();

const getFormatter = (locale: string, currency: string, fractionDigits = 2) => {
  const cacheKey = `${locale}-${currency}-${fractionDigits}`;
  if (!formatterCache.has(cacheKey)) {
    formatterCache.set(
      cacheKey,
      new Intl.NumberFormat(locale, {
        style: "currency",
        currency: currency,
        currencyDisplay: "narrowSymbol",
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: fractionDigits,
      }),
    );
  }
  return formatterCache.get(cacheKey)!;
};

export const formatPosCurrency = (cents: number): string => {
  const amount = cents / 100;
  const { locale, currency } = useSettingsStore.getState();
  return getFormatter(locale, currency).format(amount);
};

export const formatWholePosCurrency = (cents: number): string => {
  if (cents % 100 !== 0) return formatPosCurrency(cents);
  const { locale, currency } = useSettingsStore.getState();
  return getFormatter(locale, currency, 0).format(cents / 100);
};

export const formatSignedPosCurrency = (cents: number): string => {
  const sign = cents > 0 ? "+" : cents < 0 ? "−" : "";
  return `${sign}${formatPosCurrency(Math.abs(cents))}`;
};

export const sortStrings = (strings: string[]): string[] => {
  const { locale } = useSettingsStore.getState();
  return [...strings].sort((a, b) => a.localeCompare(b, locale, { sensitivity: "base" }));
};
