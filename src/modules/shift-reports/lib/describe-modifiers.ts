import { formatRepeatedModifierLabel, groupRepeatedModifiers, type SelectedModifier } from "@/modules/menu";

interface OrderedModifier extends Omit<SelectedModifier, "groupId"> {
  groupId: string | null;
}

export function describeModifiers(modifiers: OrderedModifier[]): string[] {
  return groupRepeatedModifiers(modifiers.map((modifier) => ({ ...modifier, groupId: modifier.groupId ?? "" })))
    .map(formatRepeatedModifierLabel)
    .filter((label) => label.length > 0);
}
