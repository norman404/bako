import { describe, expect, it } from "vitest";

import { formatSignedPosCurrency, formatWholePosCurrency } from "./currency";

describe("formatSignedPosCurrency", () => {
  // CASE: Money that enters, leaves or does not move
  // VALIDATES: The sign shows the direction, and zero carries none
  it.each([
    { cents: 20000, text: "+$200.00" },
    { cents: -35000, text: "−$350.00" },
    { cents: 0, text: "$0.00" },
  ])("should show $text when the amount is $cents cents", ({ cents, text }) => {
    // Arrange — the amount comes from the table

    // Act
    const formatted = formatSignedPosCurrency(cents);

    // Assert
    expect(formatted).toBe(text);
  });
});

describe("formatWholePosCurrency", () => {
  // CASE: Whole amounts and one with cents
  // VALIDATES: The decimals are dropped only when they are zero, so no money is rounded away
  it.each([
    { cents: 721_500, text: "$7,215" },
    { cents: 0, text: "$0" },
    { cents: 8_050, text: "$80.50" },
  ])("should show $text when the amount is $cents cents", ({ cents, text }) => {
    // Arrange — the amount comes from the table

    // Act
    const formatted = formatWholePosCurrency(cents);

    // Assert
    expect(formatted).toBe(text);
  });
});
