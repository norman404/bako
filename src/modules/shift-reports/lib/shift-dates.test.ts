import { describe, expect, it } from "vitest";

import { describeShiftPeriod, formatOrderMoment } from "./shift-dates";

const NOON = new Date(2026, 11, 22, 12, 0);

describe("formatOrderMoment", () => {
  // CASE: Orders taken today, right after midnight and two days ago
  // VALIDATES: Today shows only the time; any other day also shows the date
  it.each([
    { createdAt: new Date(2026, 11, 22, 16, 1), text: "16:01" },
    { createdAt: new Date(2026, 11, 22, 0, 5), text: "00:05" },
    { createdAt: new Date(2026, 11, 21, 23, 59), text: "21 dic, 23:59" },
    { createdAt: new Date(2025, 11, 22, 16, 1), text: "22 dic, 16:01" },
  ])("should show $text", ({ createdAt, text }) => {
    // Arrange — the order date comes from the table

    // Act
    const moment = formatOrderMoment(createdAt, NOON, "es-MX");

    // Assert
    expect(moment).toBe(text);
  });
});

describe("describeShiftPeriod", () => {
  // CASE: A shift that opens and closes on the same day
  // VALIDATES: The day is said once and the end is only a time
  it("should give only the closing time when the shift ends the same day", () => {
    // Arrange
    const openedAt = new Date(2026, 11, 21, 8, 2);
    const closedAt = new Date(2026, 11, 21, 16, 10);

    // Act
    const period = describeShiftPeriod(openedAt, closedAt, "es-MX");

    // Assert
    expect(period).toEqual({ weekday: "Lunes", day: "21 de diciembre", start: "08:02", end: "16:10" });
  });

  // CASE: A night shift that closes after midnight
  // VALIDATES: The end carries its own date
  it("should include the closing date when the shift ends another day", () => {
    // Arrange
    const openedAt = new Date(2026, 11, 21, 20, 0);
    const closedAt = new Date(2026, 11, 22, 2, 30);

    // Act
    const period = describeShiftPeriod(openedAt, closedAt, "en-US");

    // Assert
    expect(period).toEqual({ weekday: "Monday", day: "December 21", start: "20:00", end: "December 22, 02:30" });
  });
});
