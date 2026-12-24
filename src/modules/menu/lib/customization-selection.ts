import {
  applyFirstOptionFree,
  formatRepeatedModifierLabel,
  groupRepeatedModifiers,
  type ModifierGroup,
  type SelectedModifier,
} from "../modifier-group";

export interface GroupSelection {
  quantities: ReadonlyMap<string, number>;
  text: string;
}

export type CustomizationSelection = ReadonlyMap<string, GroupSelection>;

export interface CustomizationLine {
  key: string;
  label: string;
  amount: number;
}

const EMPTY_GROUP_SELECTION: GroupSelection = { quantities: new Map(), text: "" };

export function getGroupSelection(selection: CustomizationSelection, groupId: string): GroupSelection {
  return selection.get(groupId) ?? EMPTY_GROUP_SELECTION;
}

export function createCustomizationSelection(groups: ModifierGroup[]): CustomizationSelection {
  return new Map(
    groups.map((group) => {
      const defaults = group.options.filter((option) => option.isDefault);
      return [group.id, { quantities: new Map(defaults.map((option) => [option.id, 1])), text: "" }];
    }),
  );
}

function withGroup(
  selection: CustomizationSelection,
  groupId: string,
  changes: Partial<GroupSelection>,
): CustomizationSelection {
  return new Map(selection).set(groupId, { ...getGroupSelection(selection, groupId), ...changes });
}

export function selectOnlyOption(
  selection: CustomizationSelection,
  groupId: string,
  optionId: string,
): CustomizationSelection {
  return withGroup(selection, groupId, { quantities: new Map([[optionId, 1]]) });
}

function withQuantity(
  selection: CustomizationSelection,
  groupId: string,
  optionId: string,
  quantity: number,
): CustomizationSelection {
  const quantities = new Map(getGroupSelection(selection, groupId).quantities);
  if (quantity > 0) quantities.set(optionId, quantity);
  else quantities.delete(optionId);
  return withGroup(selection, groupId, { quantities });
}

export function toggleOption(
  selection: CustomizationSelection,
  groupId: string,
  optionId: string,
): CustomizationSelection {
  const isSelected = getGroupSelection(selection, groupId).quantities.has(optionId);
  return withQuantity(selection, groupId, optionId, isSelected ? 0 : 1);
}

export function setOptionQuantity(
  selection: CustomizationSelection,
  group: ModifierGroup,
  optionId: string,
  quantity: number,
): CustomizationSelection {
  return withQuantity(selection, group.id, optionId, Math.min(quantity, group.maxRepeat));
}

export function setGroupText(
  selection: CustomizationSelection,
  groupId: string,
  text: string,
): CustomizationSelection {
  return withGroup(selection, groupId, { text });
}

export function isGroupAnswered(group: ModifierGroup, selection: GroupSelection): boolean {
  return group.type === "text" ? selection.text.trim().length > 0 : selection.quantities.size > 0;
}

export function findMissingGroup(
  groups: ModifierGroup[],
  selection: CustomizationSelection,
): ModifierGroup | null {
  return (
    groups.find((group) => group.required && !isGroupAnswered(group, getGroupSelection(selection, group.id))) ?? null
  );
}

function buildTextModifiers(group: ModifierGroup, text: string): SelectedModifier[] {
  if (text.trim().length === 0) return [];
  return [
    {
      groupId: group.id,
      groupName: group.name,
      optionId: null,
      optionName: null,
      priceDelta: 0,
      textValue: text,
    },
  ];
}

function buildOptionModifiers(group: ModifierGroup, { quantities, text }: GroupSelection): SelectedModifier[] {
  const textValue = group.type === "single_text" && text.trim().length > 0 ? text : null;
  const modifiers = group.options.flatMap((option) => {
    const quantity = quantities.get(option.id) ?? 0;
    const units = group.allowRepeat ? quantity : Math.min(quantity, 1);
    return Array.from({ length: units }, () => ({
      groupId: group.id,
      groupName: group.name,
      optionId: option.id,
      optionName: option.name,
      priceDelta: option.priceDelta,
      textValue,
    }));
  });
  return applyFirstOptionFree(group, modifiers);
}

export function buildSelectedModifiers(
  groups: ModifierGroup[],
  selection: CustomizationSelection,
): SelectedModifier[] {
  return groups.flatMap((group) => {
    const groupSelection = getGroupSelection(selection, group.id);
    const hasOnlyText = group.type === "single_text" && groupSelection.quantities.size === 0;
    return group.type === "text" || hasOnlyText
      ? buildTextModifiers(group, groupSelection.text)
      : buildOptionModifiers(group, groupSelection);
  });
}

export function listCustomizationLines(modifiers: SelectedModifier[]): CustomizationLine[] {
  return groupRepeatedModifiers(modifiers).map((entry) => ({
    key: `${entry.modifier.groupId}:${entry.modifier.optionId ?? "text"}`,
    label: `${entry.modifier.groupName}: ${formatRepeatedModifierLabel(entry)}`,
    amount: entry.totalDelta,
  }));
}
