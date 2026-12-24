import { describe, expect, it } from "vitest";

import type { ModifierGroupType } from "../modifier-group";
import {
  EMPTY_MODIFIER_GROUP_FORM,
  moveItem,
  parseModifierGroupForm,
  updateOption,
  type ModifierGroupForm,
} from "./modifier-group-form";

const SAUCE: ModifierGroupForm = {
  ...EMPTY_MODIFIER_GROUP_FORM,
  name: "Salsa",
  options: [
    { key: "red", name: "Roja", price: "", isDefault: true },
    { key: "cheese", name: "Queso extra", price: "15", isDefault: false },
  ],
};

describe("parseModifierGroupForm", () => {
  // CASE: A group with a free option and a paid one
  // VALIDATES: Prices are saved in cents and the options keep the order of the screen
  it("should save the options in order with their price when the group is valid", () => {
    // Arrange — SAUCE is valid

    // Act
    const result = parseModifierGroupForm(SAUCE);

    // Assert
    expect(result).toMatchObject({
      success: true,
      input: {
        name: "Salsa",
        options: [
          { name: "Roja", priceDelta: 0, isDefault: true, sortOrder: 0 },
          { name: "Queso extra", priceDelta: 1500, isDefault: false, sortOrder: 1 },
        ],
      },
    });
  });

  // CASE: An empty form, and a group whose second option has no name
  // VALIDATES: The message points at the group fields or at the exact option
  it.each([
    {
      form: EMPTY_MODIFIER_GROUP_FORM,
      errors: { name: "catalog:errors.nameRequired", options: "catalog:errors.optionsRequired" },
    },
    {
      form: { ...SAUCE, options: [SAUCE.options[0], { key: "blank", name: " ", price: "15", isDefault: false }] },
      errors: { "option-1": "catalog:errors.nameRequired" },
    },
  ])("should report $errors", ({ form, errors }) => {
    // Arrange — the form comes from the table

    // Act
    const result = parseModifierGroupForm(form);

    // Assert
    expect(result).toEqual({ success: false, errors });
  });

  // CASE: A free text group, with no options or with some typed before changing the type
  // VALIDATES: It is valid and is saved without options
  it.each([
    { typed: "no options", options: [] },
    { typed: "a named and a blank option", options: [SAUCE.options[0], { ...SAUCE.options[1], name: " " }] },
  ])("should save a text group without options when it has $typed", ({ options }) => {
    // Arrange
    const form: ModifierGroupForm = { ...SAUCE, type: "text", options };

    // Act
    const result = parseModifierGroupForm(form);

    // Assert
    expect(result).toMatchObject({ success: true, input: { name: "Salsa", type: "text", options: [] } });
  });
});

describe("updateOption", () => {
  // CASE: The second option becomes the default in every type of group
  // VALIDATES: Only groups with several answers can have more than one default
  it.each<{ type: ModifierGroupType; defaults: boolean[] }>([
    { type: "single", defaults: [false, true] },
    { type: "single_text", defaults: [false, true] },
    { type: "multiple", defaults: [true, true] },
    { type: "text", defaults: [true, true] },
  ])("should leave defaults as $defaults when the type is $type", ({ type, defaults }) => {
    // Arrange
    const form = { ...SAUCE, type };

    // Act
    const options = updateOption(form, 1, { isDefault: true });

    // Assert
    expect(options.map((option) => option.isDefault)).toEqual(defaults);
  });

  // CASE: The name of a second option changes while the first one is the default
  // VALIDATES: Editing another field does not remove the default
  it("should keep the default option when another field changes", () => {
    // Arrange — "Roja" is the default

    // Act
    const options = updateOption(SAUCE, 1, { name: "Queso" });

    // Assert
    expect(options).toEqual([SAUCE.options[0], { key: "cheese", name: "Queso", price: "15", isDefault: false }]);
  });
});

describe("moveItem", () => {
  // CASE: An item moves up, moves down and jumps to the end
  // VALIDATES: The rest keep their relative order
  it.each([
    { from: 1, to: 0, moved: ["b", "a", "c"] },
    { from: 1, to: 2, moved: ["a", "c", "b"] },
    { from: 0, to: 2, moved: ["b", "c", "a"] },
  ])("should give $moved when moving $from to $to", ({ from, to, moved }) => {
    // Arrange
    const items = ["a", "b", "c"];

    // Act
    const result = moveItem(items, from, to);

    // Assert
    expect(result).toEqual(moved);
    expect(items).toEqual(["a", "b", "c"]);
  });
});
