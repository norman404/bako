import { describe, expect, it } from "vitest";

import { EMPTY_CATEGORY_FORM, parseCategoryForm } from "./category-form";

describe("parseCategoryForm", () => {
  // CASE: Only spaces were typed
  // VALIDATES: Name and description are required, each with its own message
  it("should require name and description when they are blank", () => {
    // Arrange
    const form = { ...EMPTY_CATEGORY_FORM, name: " ", description: " " };

    // Act
    const result = parseCategoryForm(form);

    // Assert
    expect(result).toEqual({
      success: false,
      errors: { name: "catalog:errors.nameRequired", description: "catalog:errors.descriptionRequired" },
    });
  });

  // CASE: A category without color, menu or printer
  // VALIDATES: The empty optional fields are saved as missing, not as empty text
  it("should save missing optional fields as null when they are empty", () => {
    // Arrange
    const form = { ...EMPTY_CATEGORY_FORM, name: " Desayunos ", description: "Hasta las 12" };

    // Act
    const result = parseCategoryForm(form);

    // Assert
    expect(result).toEqual({
      success: true,
      input: { name: "Desayunos", description: "Hasta las 12", color: null, menuId: null, printerId: null },
    });
  });
});
