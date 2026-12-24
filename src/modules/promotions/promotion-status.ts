import { isScheduleActive } from "@/lib/weekly-schedule";

import type { Promotion } from "./types";

export const PROMOTION_STATUS = {
  EXPIRED: "expired",
  RUNNING_NOW: "runningNow",
  SCHEDULED: "scheduled",
  PAUSED: "paused",
} as const;

export type PromotionStatus = (typeof PROMOTION_STATUS)[keyof typeof PROMOTION_STATUS];

export function getPromotionStatus(
  { isActive, schedule }: Pick<Promotion, "isActive" | "schedule">,
  now: Date,
): PromotionStatus {
  if (schedule.validUntil !== null && now.getTime() >= schedule.validUntil) return PROMOTION_STATUS.EXPIRED;
  if (!isActive) return PROMOTION_STATUS.PAUSED;
  return isScheduleActive(schedule, now) ? PROMOTION_STATUS.RUNNING_NOW : PROMOTION_STATUS.SCHEDULED;
}
