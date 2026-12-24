import { describe, expect, it } from "vitest";

import { PRODUCT_KIND } from "./product";
import { filterOfferedProducts, resolveActiveCategoryId } from "./product-filters";

const CATEGORIES = [{ id: "tacos" }, { id: "drinks" }];

const LATTE = { id: "latte", kind: PRODUCT_KIND.STANDARD };
const COMBO = { id: "combo", kind: PRODUCT_KIND.COMPOSITE };

describe("filterOfferedProducts", () => {
  // CASE: The menu has a latte and a combo, and the shop turns Promotions on or off.
  // VALIDATES: The register offers combos only while Promotions is on, and always offers standard products.
  it.each([
    { compositesEnabled: true, offered: [LATTE, COMBO] },
    { compositesEnabled: false, offered: [LATTE] },
  ])("should offer the right products when compositesEnabled is $compositesEnabled", ({ compositesEnabled, offered }) => {
    // Arrange
    const products = [LATTE, COMBO];

    // Act
    const result = filterOfferedProducts(products, compositesEnabled);

    // Assert
    expect(result).toEqual(offered);
  });
});

describe("resolveActiveCategoryId", () => {
  // CASE: The cashier picks a category of the current menu and is not searching.
  // VALIDATES: The chosen category stays active.
  it("should keep the selected category when it belongs to the menu", () => {
    // Arrange
    const selected = "drinks";

    // Act
    const active = resolveActiveCategoryId(selected, CATEGORIES, "");

    // Assert
    expect(active).toBe("drinks");
  });

  // CASE: The cashier searches while a category is selected.
  // VALIDATES: A search covers the whole menu, so the screen shows every category as active.
  it("should activate every category when there is a search", () => {
    // Arrange
    const selected = "drinks";

    // Act
    const active = resolveActiveCategoryId(selected, CATEGORIES, " taco ");

    // Assert
    expect(active).toBe("all");
  });

  // CASE: The cashier leaves only spaces in the search field.
  // VALIDATES: Blank text is not a search.
  it("should keep the selected category when the search is blank", () => {
    // Arrange
    const selected = "tacos";

    // Act
    const active = resolveActiveCategoryId(selected, CATEGORIES, "   ");

    // Assert
    expect(active).toBe("tacos");
  });

  // CASE: The selected category was archived or belongs to another menu.
  // VALIDATES: The cashier sees the whole menu instead of an empty grid.
  it("should activate every category when the selected one is not in the menu", () => {
    // Arrange
    const selected = "breakfast";

    // Act
    const active = resolveActiveCategoryId(selected, CATEGORIES, "");

    // Assert
    expect(active).toBe("all");
  });
});
