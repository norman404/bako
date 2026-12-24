import { compactErrors, hasErrors, type ParsedForm } from "@/lib/form-result";

import type { Category } from "../category";
import type { CategoryCreateInput } from "../ports";

export interface CategoryForm {
  name: string;
  description: string;
  color: string;
  menuId: string;
  printerId: string;
}

export const EMPTY_CATEGORY_FORM: CategoryForm = { name: "", description: "", color: "", menuId: "", printerId: "" };

export function categoryToForm(category: Category): CategoryForm {
  return {
    name: category.name,
    description: category.description,
    color: category.color ?? "",
    menuId: category.menuId ?? "",
    printerId: category.printerId ?? "",
  };
}

export function parseCategoryForm(form: CategoryForm): ParsedForm<CategoryCreateInput> {
  const name = form.name.trim();
  const description = form.description.trim();
  const errors = compactErrors({
    name: name === "" && "catalog:errors.nameRequired",
    description: description === "" && "catalog:errors.descriptionRequired",
  });
  if (hasErrors(errors)) return { success: false, errors };

  return {
    success: true,
    input: {
      name,
      description,
      color: form.color.trim() || null,
      menuId: form.menuId || null,
      printerId: form.printerId || null,
    },
  };
}
