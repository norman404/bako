import { useTranslation } from "react-i18next";

import { describeShiftDay, describeShiftHours } from "../lib/shift-dates";

interface ShiftPeriodTextProps {
  openedAt: Date;
  closedAt: Date | null;
}

export function ShiftDayText({ openedAt }: Pick<ShiftPeriodTextProps, "openedAt">) {
  const { t, i18n } = useTranslation("shift");
  const now = new Date();

  return (
    <>
      <span className="max-wide:hidden">{t("shiftDay", { ...describeShiftDay(openedAt, now, i18n.language) })}</span>
      <span className="wide:hidden">{t("shiftDay", { ...describeShiftDay(openedAt, now, i18n.language, "short") })}</span>
    </>
  );
}

export function ShiftHoursText({ openedAt, closedAt }: ShiftPeriodTextProps) {
  const { t, i18n } = useTranslation("shift");
  const { start, end } = describeShiftHours(openedAt, closedAt, i18n.language);

  return end === null ? t("shiftSince", { start }) : t("shiftHours", { start, end });
}
