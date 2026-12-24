import { useSettingsStore } from "@/modules/settings";

const formatterCache = new Map<string, Intl.NumberFormat>();

const getFormatter = (locale: string, currency: string) => {
  const cacheKey = `${locale}-${currency}`;
  if (!formatterCache.has(cacheKey)) {
    formatterCache.set(
      cacheKey,
      new Intl.NumberFormat(locale, {
        style: "currency",
        currency: currency,
        currencyDisplay: "narrowSymbol",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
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

export const formatSignedPosCurrency = (cents: number): string => {
  const sign = cents > 0 ? "+" : cents < 0 ? "−" : "";
  return `${sign}${formatPosCurrency(Math.abs(cents))}`;
};

export const sortStrings = (strings: string[]): string[] => {
  const { locale } = useSettingsStore.getState();
  return [...strings].sort((a, b) => a.localeCompare(b, locale, { sensitivity: "base" }));
};
