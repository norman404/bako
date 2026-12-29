import { describe, expect, it } from "vitest";

import { diffOrderItems, type OrderChangeLine } from "./order-changes";

const TACO: OrderChangeLine = { productId: "taco", name: "Taco", quantity: 2, unitPrice: 4_500, modifiers: [] };
const SODA: OrderChangeLine = { productId: "soda", name: "Refresco", quantity: 1, unitPrice: 2_500, modifiers: [] };

describe("diffOrderItems", () => {
  // CASE: The customer orders one more taco and gives the soda back.
  // VALIDATES: The history lists only the units that changed, not the whole sale.
  it("should list only the changed units when quantities differ", () => {
    // Arrange
    const after = [{ ...TACO, quantity: 3 }];

    // Act
    const diff = diffOrderItems([TACO, SODA], after);

    // Assert
    expect(diff).toEqual({
      addedItems: [{ name: "Taco", quantity: 1, modifiers: [] }],
      removedItems: [{ name: "Refresco", quantity: 1, modifiers: [] }],
    });
  });

  // CASE: The same product is swapped for one with extra cheese.
  // VALIDATES: Modifiers identify the line, so the swap appears on both sides.
  it("should record a swap when only the modifiers change", () => {
    // Arrange
    const withCheese = { ...TACO, modifiers: ["Queso"] };

    // Act
    const diff = diffOrderItems([TACO], [withCheese]);

    // Assert
    expect(diff).toEqual({
      addedItems: [{ name: "Taco", quantity: 2, modifiers: ["Queso"] }],
      removedItems: [{ name: "Taco", quantity: 2, modifiers: [] }],
    });
  });

  // CASE: A promotion splits one line of two tacos into two lines of one.
  // VALIDATES: Splitting a line is not a change for the customer.
  it("should find no changes when the same units are split across lines", () => {
    // Arrange
    const split = [{ ...TACO, quantity: 1 }, { ...TACO, quantity: 1 }];

    // Act
    const diff = diffOrderItems([TACO], split);

    // Assert
    expect(diff).toEqual({ addedItems: [], removedItems: [] });
  });
});
