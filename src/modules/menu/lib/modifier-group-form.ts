import { compactErrors, hasErrors, type ParsedForm } from "@/lib/form-result";

import type { ModifierGroup, ModifierGroupType } from "../modifier-group";
import type { ModifierGroupUpsertInput } from "../ports";
import { formatProductPriceInput, parseProductPriceInput } from "./product-price";

export interface ModifierOptionForm {
  key: string;
  name: string;
  price: string;
  isDefault: boolean;
}

export interface ModifierGroupForm {
  name: string;
  type: ModifierGroupType;
  isRequired: boolean;
  isFirstOptionFree: boolean;
  canRepeat: boolean;
  maxRepeat: number;
  options: ModifierOptionForm[];
}

export const EMPTY_MODIFIER_OPTION: Omit<ModifierOptionForm, "key"> = { name: "", price: "", isDefault: false };

export type ModifierGroupDraft = Omit<ModifierGroupUpsertInput, "sortOrder">;

export const EMPTY_MODIFIER_GROUP_FORM: ModifierGroupForm = {
  name: "",
  type: "single",
  isRequired: false,
  isFirstOptionFree: false,
  canRepeat: false,
  maxRepeat: 3,
  options: [],
};

export function modifierGroupToForm(group: ModifierGroup): ModifierGroupForm {
  return {
    name: group.name,
    type: group.type,
    isRequired: group.required,
    isFirstOptionFree: group.firstOptionFree,
    canRepeat: group.allowRepeat,
    maxRepeat: group.maxRepeat,
    options: group.options.map((option) => ({
      key: option.id,
      name: option.name,
      price: option.priceDelta === 0 ? "" : formatProductPriceInput(option.priceDelta),
      isDefault: option.isDefault,
    })),
  };
}

export function parseModifierGroupForm(form: ModifierGroupForm): ParsedForm<ModifierGroupDraft> {
  const name = form.name.trim();
  const options = form.type === "text" ? [] : form.options;
  const optionErrors = options.map((option, index) => [
    `option-${index}`,
    option.name.trim() === "" && "catalog:errors.nameRequired",
  ]);
  const errors = compactErrors({
    name: name === "" && "catalog:errors.nameRequired",
    options: form.type !== "text" && options.length === 0 && "catalog:errors.optionsRequired",
    ...Object.fromEntries(optionErrors),
  });
  if (hasErrors(errors)) return { success: false, errors };

  return {
    success: true,
    input: {
      name,
      type: form.type,
      required: form.isRequired,
      firstOptionFree: form.isFirstOptionFree,
      allowRepeat: form.canRepeat,
      maxRepeat: form.maxRepeat,
      options: options.map((option, index) => ({
        name: option.name.trim(),
        priceDelta: parseProductPriceInput(option.price) ?? 0,
        isDefault: option.isDefault,
        sortOrder: index,
      })),
    },
  };
}

export function updateOption(
  form: ModifierGroupForm,
  index: number,
  changes: Partial<ModifierOptionForm>,
): ModifierOptionForm[] {
  const hasSingleDefault = form.type === "single" || form.type === "single_text";
  return form.options.map((option, current) => {
    if (current === index) return { ...option, ...changes };
    return hasSingleDefault && changes.isDefault ? { ...option, isDefault: false } : option;
  });
}

export function moveItem<Item>(items: readonly Item[], from: number, to: number): Item[] {
  const moved = [...items];
  const [item] = moved.splice(from, 1);
  moved.splice(to, 0, item);
  return moved;
}

export function toReorderInput(groups: readonly ModifierGroup[]): { id: string; input: ModifierGroupUpsertInput }[] {
  return groups.map((group, sortOrder) => ({
    id: group.id,
    input: {
      name: group.name,
      type: group.type,
      required: group.required,
      firstOptionFree: group.firstOptionFree,
      allowRepeat: group.allowRepeat,
      maxRepeat: group.maxRepeat,
      sortOrder,
      options: group.options.map(({ name, priceDelta, isDefault, sortOrder: position }) => ({
        name,
        priceDelta,
        isDefault,
        sortOrder: position,
      })),
    },
  }));
}
