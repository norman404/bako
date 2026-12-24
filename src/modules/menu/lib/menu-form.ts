import type { ParsedForm } from "@/lib/form-result";

import type { MenuCreateInput } from "../ports";

export interface MenuForm {
  name: string;
  isDefault: boolean;
}

export const EMPTY_MENU_FORM: MenuForm = { name: "", isDefault: false };

export function parseMenuForm(form: MenuForm): ParsedForm<MenuCreateInput> {
  const name = form.name.trim();
  if (name === "") return { success: false, errors: { name: "catalog:errors.nameRequired" } };
  return { success: true, input: { name, isDefault: form.isDefault } };
}
