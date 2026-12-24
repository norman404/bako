import { describe, expect, it } from "vitest";

import type { ModifierGroup, ModifierGroupType } from "../modifier-group";
import {
  buildSelectedModifiers,
  createCustomizationSelection,
  findMissingGroup,
  listCustomizationLines,
  selectOnlyOption,
  setGroupText,
  setOptionQuantity,
  toggleOption,
} from "./customization-selection";

const NOW = new Date("2026-01-01T12:00:00Z");

interface OptionSeed {
  id: string;
  name: string;
  priceDelta?: number;
  isDefault?: boolean;
}

function buildGroup(type: ModifierGroupType, options: OptionSeed[], overrides: Partial<ModifierGroup> = {}): ModifierGroup {
  return {
    id: "group",
    name: "Extras",
    type,
    required: false,
    sortOrder: 0,
    firstOptionFree: false,
    allowRepeat: false,
    maxRepeat: 1,
    options: options.map((option, index) => ({
      id: option.id,
      groupId: overrides.id ?? "group",
      name: option.name,
      priceDelta: option.priceDelta ?? 0,
      isDefault: option.isDefault ?? false,
      sortOrder: index,
      createdAt: NOW,
      updatedAt: NOW,
      deletedAt: null,
    })),
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    ...overrides,
  };
}

const SAUCE = buildGroup("single", [{ id: "red", name: "Roja" }, { id: "green", name: "Verde" }], {
  id: "sauce",
  name: "Salsa",
  required: true,
});
const EXTRAS = buildGroup(
  "multiple",
  [{ id: "cheese", name: "Queso extra", priceDelta: 1500 }, { id: "avocado", name: "Aguacate", priceDelta: 1200 }],
  { id: "extras", name: "Extras", allowRepeat: true, maxRepeat: 3 },
);
const NOTES = buildGroup("text", [], { id: "notes", name: "Notas", required: true });

describe("customization selection", () => {
  // CASE: A group ships with one option marked as default
  // VALIDATES: The window opens with that option already chosen
  it("should start with the default option chosen when the group has one", () => {
    // Arrange
    const group = buildGroup("single", [{ id: "red", name: "Roja" }, { id: "green", name: "Verde", isDefault: true }]);

    // Act
    const modifiers = buildSelectedModifiers([group], createCustomizationSelection([group]));

    // Assert
    expect(modifiers.map((modifier) => modifier.optionName)).toEqual(["Verde"]);
  });

  // CASE: The cashier changes their mind in a group that takes a single option
  // VALIDATES: The new option replaces the previous one
  it("should replace the previous option when the group takes only one", () => {
    // Arrange
    const first = selectOnlyOption(createCustomizationSelection([SAUCE]), "sauce", "red");

    // Act
    const modifiers = buildSelectedModifiers([SAUCE], selectOnlyOption(first, "sauce", "green"));

    // Assert
    expect(modifiers.map((modifier) => modifier.optionName)).toEqual(["Verde"]);
  });

  // CASE: The cashier presses the same extra twice
  // VALIDATES: The second press removes it
  it("should remove the option when it is toggled twice", () => {
    // Arrange
    const chosen = toggleOption(createCustomizationSelection([EXTRAS]), "extras", "cheese");

    // Act
    const modifiers = buildSelectedModifiers([EXTRAS], toggleOption(chosen, "extras", "cheese"));

    // Assert
    expect(buildSelectedModifiers([EXTRAS], chosen)).toHaveLength(1);
    expect(modifiers).toEqual([]);
  });

  // CASE: An extra allows up to three units and the cashier asks for more, fewer or none
  // VALIDATES: The units stay between zero and the maximum of the group
  it.each([
    { asked: 9, kept: 3 },
    { asked: 2, kept: 2 },
    { asked: 0, kept: 0 },
    { asked: -1, kept: 0 },
  ])("should keep $kept units when $asked are asked for", ({ asked, kept }) => {
    // Arrange — one unit already chosen
    const selection = toggleOption(createCustomizationSelection([EXTRAS]), "extras", "cheese");

    // Act
    const modifiers = buildSelectedModifiers([EXTRAS], setOptionQuantity(selection, EXTRAS, "cheese", asked));

    // Assert
    expect(modifiers).toHaveLength(kept);
  });

  // CASE: Two mandatory groups, one of them answered only with spaces
  // VALIDATES: The first unanswered group is the one reported
  it("should report the first mandatory group without an answer", () => {
    // Arrange
    const groups = [EXTRAS, SAUCE, NOTES];
    const empty = createCustomizationSelection(groups);
    const withSauce = setGroupText(selectOnlyOption(empty, "sauce", "red"), "notes", "   ");

    // Act
    const missing = [empty, withSauce, setGroupText(withSauce, "notes", "Sin sal")].map(
      (selection) => findMissingGroup(groups, selection)?.name ?? null,
    );

    // Assert
    expect(missing).toEqual(["Salsa", "Notas", null]);
  });

  // CASE: A group mixes one option with a free comment
  // VALIDATES: The comment travels with the chosen option, and only when it says something
  it("should attach the comment to the chosen option", () => {
    // Arrange
    const group = buildGroup("single_text", [{ id: "rare", name: "Término medio" }]);
    const chosen = selectOnlyOption(createCustomizationSelection([group]), "group", "rare");

    // Act
    const texts = [chosen, setGroupText(chosen, "group", "  "), setGroupText(chosen, "group", "Al punto")].map(
      (selection) => buildSelectedModifiers([group], selection)[0]?.textValue,
    );

    // Assert
    expect(texts).toEqual([null, null, "Al punto"]);
  });

  // CASE: A comment is typed in a group with options, but none is chosen
  // VALIDATES: The comment is kept as free text at no cost, and a blank one adds nothing
  it("should keep the comment when no option is chosen", () => {
    // Arrange
    const group = buildGroup("single_text", [{ id: "rare", name: "Término medio", priceDelta: 500 }]);
    const empty = createCustomizationSelection([group]);

    // Act
    const [typed, blank] = ["Al punto", "  "].map((text) =>
      buildSelectedModifiers([group], setGroupText(empty, "group", text)),
    );

    // Assert
    expect(typed).toEqual([
      { groupId: "group", groupName: "Extras", optionId: null, optionName: null, priceDelta: 0, textValue: "Al punto" },
    ]);
    expect(blank).toEqual([]);
  });

  // CASE: A mandatory group with options only has a comment
  // VALIDATES: The comment does not replace the mandatory option
  it("should still require an option when a mandatory group only has a comment", () => {
    // Arrange
    const group = buildGroup("single_text", [{ id: "rare", name: "Término medio" }], { required: true });
    const commented = setGroupText(createCustomizationSelection([group]), "group", "Al punto");

    // Act
    const missing = findMissingGroup([group], commented);

    // Assert
    expect(missing?.id).toBe("group");
  });
});

describe("customization lines", () => {
  // CASE: Three units of cheese, one avocado, a sauce and a note
  // VALIDATES: Each choice reads as one line with its group, its count and what it adds to the price
  it("should list each choice once with its count and total", () => {
    // Arrange
    const groups = [SAUCE, EXTRAS, NOTES];
    let selection = createCustomizationSelection(groups);
    selection = selectOnlyOption(selection, "sauce", "green");
    selection = setOptionQuantity(selection, EXTRAS, "cheese", 3);
    selection = toggleOption(selection, "extras", "avocado");
    selection = setGroupText(selection, "notes", "Sin sal");

    // Act
    const lines = listCustomizationLines(buildSelectedModifiers(groups, selection));

    // Assert
    expect(lines.map(({ label, amount }) => [label, amount])).toEqual([
      ["Salsa: Verde", 0],
      ["Extras: Queso extra ×3", 4500],
      ["Extras: Aguacate", 1200],
      ["Notas: Sin sal", 0],
    ]);
  });

  // CASE: The first extra of the group is free
  // VALIDATES: The free unit is not charged in the line
  it("should not charge the free unit when the first option is free", () => {
    // Arrange
    const group = { ...EXTRAS, firstOptionFree: true };
    const selection = setOptionQuantity(createCustomizationSelection([group]), group, "cheese", 2);

    // Act
    const lines = listCustomizationLines(buildSelectedModifiers([group], selection));

    // Assert
    expect(lines.map((line) => line.amount)).toEqual([1500]);
  });
});
