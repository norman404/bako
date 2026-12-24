import { describe, expect, it } from "vitest";

import { activeHours, chartScale, describeDateRange } from "./sales-chart";

describe("chartScale", () => {
  // CASE: A quiet day, a normal week and a month of a big business, in cents
  // VALIDATES: The axis always covers the tallest bar with round amounts and at most four steps
  it.each([
    { maximum: 4_500, ticks: [0, 5_000] },
    { maximum: 20_000, ticks: [0, 5_000, 10_000, 15_000, 20_000] },
    { maximum: 20_001, ticks: [0, 10_000, 20_000, 30_000] },
    { maximum: 721_500, ticks: [0, 200_000, 400_000, 600_000, 800_000] },
    { maximum: 95_000_000, ticks: [0, 25_000_000, 50_000_000, 75_000_000, 100_000_000] },
  ])("should use $ticks when the tallest bar is $maximum", ({ maximum, ticks }) => {
    // Arrange — the amount comes from the table

    // Act
    const scale = chartScale(maximum);

    // Assert
    expect(scale).toEqual({ top: ticks[ticks.length - 1], ticks });
  });
});

describe("activeHours", () => {
  // CASE: Sales at 9, 11 and 23, sales only at midnight, and a day without sales
  // VALIDATES: The chart starts and ends with a sale and keeps the empty hours in between
  it.each([
    { sold: [9, 11], hours: [9, 10, 11] },
    { sold: [22, 23], hours: [22, 23] },
    { sold: [0], hours: [0] },
    { sold: [], hours: [] },
  ])("should show $hours when there are sales at $sold", ({ sold, hours }) => {
    // Arrange
    const hourlySales = Array.from({ length: 24 }, (_, hour) => ((sold as number[]).includes(hour) ? 4_500 : 0));

    // Act
    const visible = activeHours(hourlySales);

    // Assert
    expect(visible.map(({ hour }) => hour)).toEqual(hours);
  });
});

describe("describeDateRange", () => {
  // CASE: One day, a range in a month, across months, across years and in a past year
  // VALIDATES: Month and year are said only when they are needed to know the dates
  it.each([
    { first: [2026, 11, 22], last: [2026, 11, 22], from: "martes 22 de diciembre", to: null },
    { first: [2026, 11, 16], last: [2026, 11, 22], from: "16", to: "22 de diciembre" },
    { first: [2026, 10, 28], last: [2026, 11, 4], from: "28 de noviembre", to: "4 de diciembre" },
    { first: [2025, 11, 28], last: [2026, 0, 4], from: "28 de diciembre de 2025", to: "4 de enero de 2026" },
    { first: [2025, 11, 1], last: [2025, 11, 5], from: "1", to: "5 de diciembre de 2025" },
  ])("should say $from to $to", ({ first, last, from, to }) => {
    // Arrange
    const [firstDay, lastDay] = [first, last].map(([year, month, day]) => new Date(year, month, day));
    const now = new Date(2026, 11, 22);

    // Act
    const range = describeDateRange(firstDay, lastDay, now, "es-MX");

    // Assert
    expect(range).toEqual({ from, to });
  });

  // CASE: The same range for someone who reads dates month first
  // VALIDATES: Both dates carry their month, because a lone number would not read as a date
  it("should repeat the month when the language writes it first", () => {
    // Arrange
    const now = new Date(2026, 11, 22);

    // Act
    const range = describeDateRange(new Date(2026, 11, 16), new Date(2026, 11, 22), now, "en-US");

    // Assert
    expect(range).toEqual({ from: "December 16", to: "December 22" });
  });
});
