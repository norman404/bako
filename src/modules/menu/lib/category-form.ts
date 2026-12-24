import { compactErrors, hasErrors, type ParsedForm } from "@/lib/form-result";

import type { Category } from "../category";
import type { CategoryCreateInput } from "../ports";

export interface CategoryForm {
  name: string;
  description: string;
  color: string;
  printerId: string;
}

export const EMPTY_CATEGORY_FORM: CategoryForm = { name: "", description: "", color: "", printerId: "" };

export function categoryToForm(category: Category): CategoryForm {
  return {
    name: category.name,
    description: category.description,
    color: category.color ?? "",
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
      printerId: form.printerId || null,
    },
  };
}
