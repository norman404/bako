import { Archive, LayoutGrid } from "lucide-react";
import { useTranslation } from "react-i18next";

import { ColorInput } from "@/components/ColorInput";
import { fieldErrorId, FormCard, FormRow, TextRow } from "@/components/ui/EditorFields";
import { EditorPane } from "@/components/ui/EditorPane";
import { DetailPlaceholder, ListDetail, ListPane, ListRow } from "@/components/ui/ListDetail";
import { NewButton } from "@/components/ui/NewButton";
import { RemoveAction } from "@/components/ui/RemoveAction";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useEditorForm } from "@/lib/use-editor-form";
import { useEditorSelection } from "@/lib/use-editor-selection";
import { useFeatureFlagsStore } from "@/modules/feature-flags";
import { usePrinters } from "@/modules/printer";

import type { Category } from "../category";
import { categoryToForm, EMPTY_CATEGORY_FORM, parseCategoryForm } from "../lib/category-form";
import { translateMenuError } from "../lib/translate-menu-error";
import { useArchiveCategory, useCategories, useCreateCategory, useUpdateCategory } from "../use-categories";
import { useMenus } from "../use-menus";
import { CategoryMark } from "./CategoryMark";

export function CategorySettingsPanel() {
  const { t } = useTranslation("catalog");
  const categoriesQuery = useCategories();
  const categories = categoriesQuery.data ?? [];
  const { selected, editorKey, open } = useEditorSelection(categories, categories[0]);

  return (
    <ListDetail>
      <ListPane
        title={t("categories.title")}
        action={<NewButton text={t("categories.new")} label={t("categories.newTitle")} onClick={() => open(null)} />}
        query={categoriesQuery}
        empty={categories.length > 0 ? null : { icon: LayoutGrid, message: t("categories.empty") }}
      >
        {categories.map((category) => (
          <ListRow
            key={category.id}
            isSelected={category.id === selected?.id}
            leading={<CategoryMark name={category.name} color={category.color} />}
            title={category.name}
            detail={category.description}
            onSelect={() => open(category.id)}
          />
        ))}
      </ListPane>
      {categoriesQuery.data ? (
        <CategoryEditor key={editorKey} category={selected} onDone={() => open(null)} />
      ) : (
        <DetailPlaceholder />
      )}
    </ListDetail>
  );
}

interface CategoryEditorProps {
  category: Category | null;
  onDone: () => void;
}

function CategoryEditor({ category, onDone }: CategoryEditorProps) {
  const { t } = useTranslation(["catalog", "errors"]);
  const multipleMenusEnabled = useFeatureFlagsStore((state) => state.flags.multiple_menus_enabled ?? false);
  const comandasEnabled = useFeatureFlagsStore((state) => state.flags.comandas_enabled ?? false);
  const { data: menus = [] } = useMenus();
  const { data: printers = [] } = usePrinters();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const archiveCategory = useArchiveCategory();

  const { form, patch, errorOf, saveError, attempt, submit } = useEditorForm({
    idPrefix: "category",
    initialForm: category ? categoryToForm(category) : EMPTY_CATEGORY_FORM,
    parse: parseCategoryForm,
    save: async (input) => {
      if (category) await updateCategory.mutateAsync({ id: category.id, input });
      else await createCategory.mutateAsync(input);
      onDone();
    },
    describeError: (error) => translateMenuError(error, t),
  });
  const descriptionError = errorOf("description");

  return (
    <EditorPane
      title={category?.name ?? t("categories.newTitle")}
      submitLabel={t(category ? "saveChanges" : "categories.create")}
      isSaving={createCategory.isPending || updateCategory.isPending}
      error={saveError}
      onSubmit={submit}
      removeAction={
        category ? (
          <RemoveAction
            icon={Archive}
            label={t("archive")}
            title={t("archiveTitle", { name: category.name })}
            description={t("categories.archiveDescription")}
            isPending={archiveCategory.isPending}
            onConfirm={() =>
              attempt(async () => {
                await archiveCategory.mutateAsync(category.id);
                onDone();
              })
            }
          />
        ) : null
      }
    >
      <FormCard>
        <TextRow
          id="category-name"
          label={t("name")}
          value={form.name}
          error={errorOf("name")}
          onValueChange={(name) => patch({ name })}
        />
        <FormRow id="category-description" label={t("description")} error={descriptionError}>
          <Textarea
            id="category-description"
            rows={2}
            value={form.description}
            onChange={(event) => patch({ description: event.currentTarget.value })}
            aria-invalid={descriptionError ? true : undefined}
            aria-describedby={descriptionError ? fieldErrorId("category-description") : undefined}
            className="min-h-16 aria-invalid:border-danger"
          />
        </FormRow>
        <FormRow id="category-color" label={t("categories.color")}>
          <ColorInput
            id="category-color"
            value={form.color}
            placeholder={t("optional")}
            onChange={(color) => patch({ color })}
          />
        </FormRow>
      </FormCard>

      {multipleMenusEnabled || comandasEnabled ? (
        <FormCard>
          {multipleMenusEnabled ? (
            <FormRow id="category-menu" label={t("categories.menu")}>
              <Select value={form.menuId} onValueChange={(menuId) => patch({ menuId })}>
                <SelectTrigger id="category-menu">
                  <SelectValue placeholder={t("categories.menuPlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  {menus.map((menu) => (
                    <SelectItem key={menu.id} value={menu.id}>
                      {menu.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormRow>
          ) : null}
          {comandasEnabled ? (
            <FormRow id="category-printer" label={t("categories.printer")}>
              <Select value={form.printerId} onValueChange={(printerId) => patch({ printerId })}>
                <SelectTrigger id="category-printer">
                  <SelectValue placeholder={t("categories.noPrinter")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">{t("categories.noPrinter")}</SelectItem>
                  {printers.map((printer) => (
                    <SelectItem key={printer.id} value={printer.id}>
                      {printer.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormRow>
          ) : null}
        </FormCard>
      ) : null}
    </EditorPane>
  );
}
