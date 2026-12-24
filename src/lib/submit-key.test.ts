import { describe, expect, it } from "vitest";

import { isSubmitKey } from "./submit-key";

describe("isSubmitKey", () => {
  // CASE: The cashier types in a field, presses Enter, holds the Enter that opened the dialog, or confirms an IME text.
  // VALIDATES: Only a fresh Enter submits, so opening the checkout with a held key never charges by itself.
  it.each([
    { event: { key: "Enter", repeat: false, isComposing: false }, submits: true },
    { event: { key: "Enter", repeat: true, isComposing: false }, submits: false },
    { event: { key: "Enter", repeat: false, isComposing: true }, submits: false },
    { event: { key: "5", repeat: false, isComposing: false }, submits: false },
  ])("should return $submits when the event is $event", ({ event, submits }) => {
    // Arrange — the event comes from the table

    // Act
    const result = isSubmitKey(event);

    // Assert
    expect(result).toBe(submits);
  });
});
