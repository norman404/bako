import { describe, expect, it } from "vitest";

import { getPromotionStatus, PROMOTION_STATUS } from "./promotion-status";

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const AFTERNOON = { days: EVERY_DAY, startMinute: 14 * 60, endMinute: 18 * 60 };
const UNTIL_MIDNIGHT = { days: EVERY_DAY, startMinute: 14 * 60, endMinute: 24 * 60 };
const NEXT_MIDNIGHT = new Date(2026, 5, 11).getTime();

describe("getPromotionStatus", () => {
  // CASE: An open-ended afternoon promotion is seen inside and outside its hours, switched on and off.
  // VALIDATES: The list says whether it applies now, waits for its hours or was paused by hand.
  it.each([
    { status: PROMOTION_STATUS.RUNNING_NOW, isActive: true, hour: 15 },
    { status: PROMOTION_STATUS.SCHEDULED, isActive: true, hour: 10 },
    { status: PROMOTION_STATUS.PAUSED, isActive: false, hour: 15 },
  ])("should return $status when isActive is $isActive at $hour:00", ({ status, isActive, hour }) => {
    // Arrange
    const promotion = { isActive, schedule: { windows: [AFTERNOON], validFrom: null, validUntil: null } };

    // Act
    const result = getPromotionStatus(promotion, new Date(2026, 5, 10, hour));

    // Assert
    expect(result).toBe(status);
  });

  // CASE: A promotion valid through June 10 is seen right before and right at the following midnight.
  // VALIDATES: It runs through its whole last day and is expired from the first instant of the next one.
  it.each([
    { status: PROMOTION_STATUS.RUNNING_NOW, time: NEXT_MIDNIGHT - 1, moment: "one millisecond before the end" },
    { status: PROMOTION_STATUS.EXPIRED, time: NEXT_MIDNIGHT, moment: "exactly at the end" },
  ])("should return $status when it is $moment", ({ status, time }) => {
    // Arrange
    const schedule = { windows: [UNTIL_MIDNIGHT], validFrom: null, validUntil: NEXT_MIDNIGHT };

    // Act
    const result = getPromotionStatus({ isActive: true, schedule }, new Date(time));

    // Assert
    expect(result).toBe(status);
  });

  // CASE: A paused promotion also passed its last valid day.
  // VALIDATES: The list shows it as expired, because switching it on would not bring it back.
  it("should return expired when a paused promotion passed its end date", () => {
    // Arrange
    const schedule = { windows: [AFTERNOON], validFrom: null, validUntil: NEXT_MIDNIGHT };

    // Act
    const result = getPromotionStatus({ isActive: false, schedule }, new Date(NEXT_MIDNIGHT));

    // Assert
    expect(result).toBe(PROMOTION_STATUS.EXPIRED);
  });
});
