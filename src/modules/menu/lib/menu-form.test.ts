import { describe, expect, it } from "vitest";

import { parseMenuForm } from "./menu-form";

describe("parseMenuForm", () => {
  // CASE: A blank name and a name with spaces around it
  // VALIDATES: The name is required and saved trimmed
  it.each([
    { name: "  ", result: { success: false, errors: { name: "catalog:errors.nameRequired" } } },
    { name: " Noche ", result: { success: true, input: { name: "Noche", isDefault: true } } },
  ])("should return $result.success for the name '$name'", ({ name, result }) => {
    // Arrange
    const form = { name, isDefault: true };

    // Act
    const parsed = parseMenuForm(form);

    // Assert
    expect(parsed).toEqual(result);
  });
});
