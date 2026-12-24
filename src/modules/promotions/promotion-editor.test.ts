import { describe, expect, it } from "vitest";

import { emptyPromotionForm, parsePromotionForm, promotionToForm, TARGET_KIND, type PromotionForm } from "./promotion-editor";
import { PROMOTION_TYPE, type Promotion } from "./types";

const COKE = { kind: TARGET_KIND.PRODUCT, refId: "coca-cola", quantity: 1 };
const TWO_FOR_ONE: PromotionForm = { ...emptyPromotionForm(), name: "2x1 en Coca", targets: [COKE] };
const BUNDLE: PromotionForm = {
  ...TWO_FOR_ONE,
  type: PROMOTION_TYPE.BUNDLE,
  bundlePrice: "50",
  targets: [COKE, { kind: TARGET_KIND.CATEGORY, refId: "postres", quantity: 1 }],
};

describe("parsePromotionForm", () => {
  // CASE: A 2x1 and a fixed-price package, both complete
  // VALIDATES: Each type saves only its own numbers, and a category is not mistaken for a product
  it("should save only the numbers of the chosen type", () => {
    // Arrange — both forms carry values of the other type

    // Act
    const twoForOne = parsePromotionForm({ ...TWO_FOR_ONE, bundlePrice: "50" });
    const bundle = parsePromotionForm(BUNDLE);

    // Assert
    expect(twoForOne).toMatchObject({ success: true, input: { buyQuantity: 2, payQuantity: 1, bundlePrice: null } });
    expect(bundle).toMatchObject({
      success: true,
      input: {
        buyQuantity: null,
        payQuantity: null,
        bundlePrice: 5000,
        targets: [
          { productId: "coca-cola", categoryId: null, quantity: 1 },
          { productId: null, categoryId: "postres", quantity: 1 },
        ],
      },
    });
  });

  // CASE: Each thing that can be missing or contradictory in a promotion
  // VALIDATES: The message lands on the field that has to change
  it.each<{ problem: string; form: PromotionForm; errors: Record<string, string> }>([
    { problem: "no name", form: { ...TWO_FOR_ONE, name: " " }, errors: { name: "promotions:errors.nameRequired" } },
    {
      problem: "paying as many as it takes",
      form: { ...TWO_FOR_ONE, payQuantity: 2 },
      errors: { pay: "promotions:errors.quantitiesInvalid" },
    },
    { problem: "no targets", form: { ...BUNDLE, targets: [] }, errors: { targets: "promotions:errors.targetsRequired" } },
    {
      problem: "a package of one unit",
      form: { ...BUNDLE, targets: [COKE] },
      errors: { targets: "promotions:errors.bundleTooSmall" },
    },
    {
      problem: "a package without price",
      form: { ...BUNDLE, bundlePrice: "" },
      errors: { price: "promotions:errors.bundlePriceInvalid" },
    },
    {
      problem: "a slot without days",
      form: { ...TWO_FOR_ONE, schedule: { ...TWO_FOR_ONE.schedule, windows: [{ days: [], start: "14:00", end: "18:00" }] } },
      errors: { "schedule-0": "common:schedule.errors.daysRequired" },
    },
  ])("should point at the field with $problem", ({ form, errors }) => {
    // Arrange — the form comes from the table

    // Act
    const result = parsePromotionForm(form);

    // Assert
    expect(result).toEqual({ success: false, errors });
  });
});

describe("promotionToForm", () => {
  // CASE: A saved package is opened and saved again without changes
  // VALIDATES: Nothing changes in the round trip
  it("should keep the saved values when a promotion is opened and saved unchanged", () => {
    // Arrange
    const promotion: Promotion = {
      id: "papas",
      name: "Papas y horchata",
      type: PROMOTION_TYPE.BUNDLE,
      buyQuantity: null,
      payQuantity: null,
      bundlePrice: 5000,
      isActive: false,
      schedule: { windows: [{ days: [1, 5], startMinute: 840, endMinute: 1080 }], validFrom: null, validUntil: null },
      targets: [
        { productId: "papas", categoryId: null, quantity: 2 },
        { productId: null, categoryId: "bebidas", quantity: 1 },
      ],
    };

    // Act
    const result = parsePromotionForm(promotionToForm(promotion));

    // Assert
    const { id: _id, ...saved } = promotion;
    expect(result).toEqual({ success: true, input: saved });
  });
});
