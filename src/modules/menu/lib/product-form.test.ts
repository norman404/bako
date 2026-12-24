import { describe, expect, it } from "vitest";

import type { ParsedForm } from "@/lib/form-result";
import { PRODUCT_KIND, type Product } from "../product";
import { emptyProductForm, parseProductForm, productToForm, type ProductForm } from "./product-form";

const TACO: ProductForm = { ...emptyProductForm("tacos"), name: " Taco de pescado ", price: "55" };
const PACKAGE: ProductForm = {
  ...TACO,
  isComposite: true,
  components: [
    { productId: "churros", quantity: 1 },
    { productId: "flan", quantity: 1 },
  ],
};

function errorsOf(result: ParsedForm<unknown>) {
  return result.success ? null : result.errors;
}

describe("parseProductForm", () => {
  // CASE: An administrator fills only the name and the price
  // VALIDATES: The product is saved in cents, trimmed, with no cost, no minutes and as a plain product
  it("should save a plain product when only name and price are filled", () => {
    // Arrange — TACO has a name with spaces and a price of 55

    // Act
    const result = parseProductForm(TACO);

    // Assert
    expect(result).toMatchObject({
      success: true,
      input: {
        name: "Taco de pescado",
        categoryId: "tacos",
        price: 5500,
        costPrice: 0,
        prepTimeMinutes: 0,
        kind: PRODUCT_KIND.STANDARD,
        components: [],
        availabilitySchedule: null,
      },
    });
  });

  // CASE: Several fields are wrong at once
  // VALIDATES: Every wrong field gets its own message
  it("should report each wrong field when several are invalid", () => {
    // Arrange
    const form = { ...TACO, name: "  ", categoryId: "", price: "", costPrice: "-3", prepTimeMinutes: "5 min" };

    // Act
    const errors = errorsOf(parseProductForm(form));

    // Assert
    expect(errors).toEqual({
      name: "catalog:errors.nameRequired",
      category: "catalog:errors.categoryRequired",
      price: "catalog:errors.priceInvalid",
      cost: "catalog:errors.costInvalid",
      prep: "catalog:errors.minutesInvalid",
    });
  });

  // CASE: Packages with one unit, two units of one product and two products
  // VALIDATES: A package needs at least two units, whatever products they come from
  it.each([
    { components: [{ productId: "flan", quantity: 1 }], errors: { components: "catalog:errors.componentsTooFew" } },
    { components: [{ productId: "flan", quantity: 2 }], errors: null },
    { components: PACKAGE.components, errors: null },
  ])("should return $errors for $components", ({ components, errors }) => {
    // Arrange
    const form = { ...PACKAGE, components };

    // Act
    const result = errorsOf(parseProductForm(form));

    // Assert
    expect(result).toEqual(errors);
  });

  // CASE: The package switch is turned off after choosing products and a schedule without days
  // VALIDATES: What belongs to the package is neither validated nor saved
  it("should ignore the package fields when the product is not a package", () => {
    // Arrange
    const schedule = { windows: [{ days: [], start: "", end: "" }], validFrom: "", validUntil: "" };
    const form = { ...PACKAGE, isComposite: false, hasSchedule: true, schedule };

    // Act
    const result = parseProductForm(form);

    // Assert
    expect(result).toMatchObject({ success: true, input: { components: [], availabilitySchedule: null } });
  });

  // CASE: A package sold only on a schedule that has no days
  // VALIDATES: The schedule error reaches its field
  it("should reject a scheduled package when a time slot has no days", () => {
    // Arrange
    const schedule = { windows: [{ days: [], start: "14:00", end: "18:00" }], validFrom: "", validUntil: "" };
    const form = { ...PACKAGE, hasSchedule: true, schedule };

    // Act
    const errors = errorsOf(parseProductForm(form));

    // Assert
    expect(errors).toEqual({ "schedule-0": "common:schedule.errors.daysRequired" });
  });
});

describe("productToForm", () => {
  // CASE: A saved product is opened and saved again without changes
  // VALIDATES: Nothing changes in the round trip, and a cost of zero shows as an empty field
  it("should keep the saved values when a product is opened and saved unchanged", () => {
    // Arrange
    const product: Product = {
      id: "combo",
      name: "Combo",
      description: "Dulce",
      categoryId: "postres",
      menuIds: ["noche"],
      image: "",
      price: 8050,
      costPrice: 0,
      prepTimeMinutes: 7,
      isPopular: true,
      kind: PRODUCT_KIND.COMPOSITE,
      components: PACKAGE.components,
      availabilitySchedule: {
        windows: [{ days: [1, 2], startMinute: 840, endMinute: 1440 }],
        validFrom: null,
        validUntil: null,
      },
      createdAt: new Date(0),
      updatedAt: new Date(0),
      deletedAt: null,
    };

    // Act
    const form = productToForm(product);
    const result = parseProductForm(form);

    // Assert
    const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, deletedAt: _deletedAt, ...saved } = product;
    expect(form).toMatchObject({ price: "80.50", costPrice: "", prepTimeMinutes: "7" });
    expect(result).toEqual({ success: true, input: saved });
  });
});
