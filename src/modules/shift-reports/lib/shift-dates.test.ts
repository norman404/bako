import { describe, expect, it } from "vitest";

import { describeShiftDay, describeShiftHours, formatOrderMoment } from "./shift-dates";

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

describe("describeShiftDay", () => {
  // CASE: A shift of this year and one of last year, in a wide and in a narrow list
  // VALIDATES: The year is said only when it is not the current one
  it.each([
    { openedAt: new Date(2026, 11, 21, 8, 2), width: "long" as const, weekday: "Lunes", day: "21 de diciembre" },
    { openedAt: new Date(2026, 11, 21, 8, 2), width: "short" as const, weekday: "Lun", day: "21 dic" },
    { openedAt: new Date(2025, 11, 21, 8, 2), width: "long" as const, weekday: "Domingo", day: "21 de diciembre de 2025" },
  ])("should say $weekday $day", ({ openedAt, width, weekday, day }) => {
    // Arrange — today is December 22, 2026

    // Act
    const description = describeShiftDay(openedAt, NOON, "es-MX", width);

    // Assert
    expect(description).toEqual({ weekday, day });
  });
});

describe("describeShiftHours", () => {
  // CASE: A shift still open, one closed the same day and one closed after midnight
  // VALIDATES: An open shift has no end, and the closing date appears only when it is another day
  it.each([
    { closedAt: null, end: null },
    { closedAt: new Date(2026, 11, 21, 23, 40), end: "23:40" },
    { closedAt: new Date(2026, 11, 22, 2, 30), end: "22 de diciembre, 02:30" },
  ])("should end at $end", ({ closedAt, end }) => {
    // Arrange
    const openedAt = new Date(2026, 11, 21, 20, 0);

    // Act
    const hours = describeShiftHours(openedAt, closedAt, "es-MX");

    // Assert
    expect(hours).toEqual({ start: "20:00", end });
  });
});
