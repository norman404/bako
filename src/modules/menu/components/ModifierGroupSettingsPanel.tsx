import { Archive, ArrowDown, ArrowUp, SlidersHorizontal } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  CheckOption,
  FormCard,
  FormGroupRow,
  FormRow,
  FormSection,
  SwitchRow,
  TextRow,
} from "@/components/ui/EditorFields";
import { EditorPane } from "@/components/ui/EditorPane";
import { DetailPlaceholder, ListDetail, ListPane, ListRow } from "@/components/ui/ListDetail";
import { NewButton } from "@/components/ui/NewButton";
import { RemoveAction } from "@/components/ui/RemoveAction";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Stepper } from "@/components/ui/Stepper";
import { useEditorForm } from "@/lib/use-editor-form";
import { useEditorSelection } from "@/lib/use-editor-selection";

import {
  EMPTY_MODIFIER_GROUP_FORM,
  modifierGroupToForm,
  moveItem,
  parseModifierGroupForm,
  toReorderInput,
} from "../lib/modifier-group-form";
import { translateMenuError } from "../lib/translate-menu-error";
import type { ModifierGroup, ModifierGroupType } from "../modifier-group";
import { useCategories } from "../use-categories";
import {
  useArchiveModifierGroup,
  useAssignModifierGroup,
  useCategoryAssignments,
  useCreateModifierGroup,
  useModifierGroups,
  useProductAssignments,
  useReorderModifierGroups,
  useUnassignModifierGroup,
  useUpdateModifierGroup,
} from "../use-modifier-groups";
import { useProducts } from "../use-products";
import { OptionsEditor } from "./OptionsEditor";

const TYPE_LABELS: Record<ModifierGroupType, string> = {
  single: "modifiers.types.single",
  multiple: "modifiers.types.multiple",
  text: "modifiers.types.text",
  single_text: "modifiers.types.singleText",
};
const GROUP_TYPES: ModifierGroupType[] = ["single", "multiple", "text", "single_text"];
const MAX_REPEAT_LIMIT = 99;

export function ModifierGroupSettingsPanel() {
  const { t } = useTranslation(["catalog", "errors"]);
  const groupsQuery = useModifierGroups();
  const reorderGroups = useReorderModifierGroups();
  const groups = groupsQuery.data ?? [];
  const { selected, editorKey, open } = useEditorSelection(groups);

  function moveGroup(from: number, to: number) {
    reorderGroups.mutate(
      { groups: toReorderInput(moveItem(groups, from, to)) },
      { onError: (error) => toast.error(translateMenuError(error, t)) },
    );
  }

  return (
    <ListDetail>
      <ListPane
        title={t("modifiers.title")}
        action={<NewButton text={t("modifiers.new")} label={t("modifiers.newTitle")} onClick={() => open(null)} />}
        query={groupsQuery}
        empty={groups.length > 0 ? null : { icon: SlidersHorizontal, message: t("modifiers.empty") }}
      >
        {groups.map((group, index) => (
          <ListRow
            key={group.id}
            isSelected={group.id === selected?.id}
            title={group.name}
            detail={t(TYPE_LABELS[group.type])}
            actions={
              group.id === selected?.id ? (
                <span className="flex shrink-0 pr-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("modifiers.moveGroupUp")}
                    disabled={index === 0 || reorderGroups.isPending}
                    onClick={() => moveGroup(index, index - 1)}
                  >
                    <ArrowUp className="size-[18px]" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("modifiers.moveGroupDown")}
                    disabled={index === groups.length - 1 || reorderGroups.isPending}
                    onClick={() => moveGroup(index, index + 1)}
                  >
                    <ArrowDown className="size-[18px]" aria-hidden="true" />
                  </Button>
                </span>
              ) : null
            }
            onSelect={() => open(group.id)}
          />
        ))}
      </ListPane>
      {groupsQuery.data ? (
        <ModifierGroupEditor key={editorKey} group={selected} onDone={() => open(null)} />
      ) : (
        <DetailPlaceholder />
      )}
    </ListDetail>
  );
}

interface ModifierGroupEditorProps {
  group: ModifierGroup | null;
  onDone: () => void;
}

function ModifierGroupEditor({ group, onDone }: ModifierGroupEditorProps) {
  const { t } = useTranslation(["catalog", "errors"]);
  const createGroup = useCreateModifierGroup();
  const updateGroup = useUpdateModifierGroup();
  const archiveGroup = useArchiveModifierGroup();

  const { form, patch, errorOf, saveError, attempt, submit } = useEditorForm({
    idPrefix: "modifier",
    initialForm: group ? modifierGroupToForm(group) : EMPTY_MODIFIER_GROUP_FORM,
    parse: parseModifierGroupForm,
    save: async (draft) => {
      const input = { ...draft, sortOrder: group?.sortOrder ?? 0 };
      if (group) await updateGroup.mutateAsync({ id: group.id, input });
      else await createGroup.mutateAsync(input);
      onDone();
    },
    describeError: (error) => translateMenuError(error, t),
  });

  return (
    <EditorPane
      title={group?.name ?? t("modifiers.newTitle")}
      submitLabel={t(group ? "saveChanges" : "modifiers.create")}
      isSaving={createGroup.isPending || updateGroup.isPending}
      error={saveError}
      onSubmit={submit}
      removeAction={
        group ? (
          <RemoveAction
            icon={Archive}
            label={t("archive")}
            title={t("archiveTitle", { name: group.name })}
            description={t("modifiers.archiveDescription")}
            isPending={archiveGroup.isPending}
            onConfirm={() =>
              attempt(async () => {
                await archiveGroup.mutateAsync(group.id);
                onDone();
              })
            }
          />
        ) : null
      }
    >
      <FormCard>
        <TextRow
          id="modifier-name"
          label={t("name")}
          value={form.name}
          error={errorOf("name")}
          onValueChange={(name) => patch({ name })}
        />
        <FormRow id="modifier-type" label={t("modifiers.type")}>
          <Select value={form.type} onValueChange={(type: ModifierGroupType) => patch({ type })}>
            <SelectTrigger id="modifier-type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {GROUP_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {t(TYPE_LABELS[type])}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormRow>
        <SwitchRow
          id="modifier-required"
          label={t("modifiers.required")}
          checked={form.isRequired}
          onCheckedChange={(isRequired) => patch({ isRequired })}
        />
        {form.type === "multiple" ? (
          <>
            <SwitchRow
              id="modifier-first-free"
              label={t("modifiers.firstOptionFree")}
              checked={form.isFirstOptionFree}
              onCheckedChange={(isFirstOptionFree) => patch({ isFirstOptionFree })}
            />
            <SwitchRow
              id="modifier-can-repeat"
              label={t("modifiers.canRepeat")}
              checked={form.canRepeat}
              onCheckedChange={(canRepeat) => patch({ canRepeat })}
            />
            {form.canRepeat ? (
              <FormGroupRow id="modifier-max-repeat" label={t("modifiers.maxRepeat")}>
                <Stepper
                  value={form.maxRepeat}
                  min={1}
                  max={MAX_REPEAT_LIMIT}
                  decreaseLabel={t("common:decrease", { name: t("modifiers.maxRepeat") })}
                  increaseLabel={t("common:increase", { name: t("modifiers.maxRepeat") })}
                  onDecrease={() => patch({ maxRepeat: form.maxRepeat - 1 })}
                  onIncrease={() => patch({ maxRepeat: form.maxRepeat + 1 })}
                  className="justify-self-start"
                />
              </FormGroupRow>
            ) : null}
          </>
        ) : null}
      </FormCard>

      {form.type === "text" ? null : (
        <OptionsEditor form={form} errorOf={errorOf} onChange={(options) => patch({ options })} />
      )}

      {group ? <AssignmentSection groupId={group.id} /> : null}
    </EditorPane>
  );
}

function AssignmentSection({ groupId }: { groupId: string }) {
  const { t } = useTranslation(["catalog", "errors"]);
  const { data: categories = [] } = useCategories();
  const { data: products = [] } = useProducts();
  const { data: categoryAssignments } = useCategoryAssignments();
  const { data: productAssignments } = useProductAssignments();
  const assignGroup = useAssignModifierGroup();
  const unassignGroup = useUnassignModifierGroup();
  const isSaving = assignGroup.isPending || unassignGroup.isPending;

  function setAssigned(isAssigned: boolean, target: { categoryId: string } | { productId: string }) {
    const mutation = isAssigned ? assignGroup : unassignGroup;
    mutation.mutate(
      { groupId, ...target },
      { onError: (error) => toast.error(translateMenuError(error, t)) },
    );
  }

  return (
    <FormSection
      title={t("modifiers.assignment")}
      action={<span className="text-xs text-text-dim">{t("modifiers.assignmentHint")}</span>}
    >
      <FormCard className="grid gap-2">
        {categories.length > 0 ? (
          <FormGroupRow id="modifier-categories" label={t("categories.title")} className={ASSIGNMENT_ROW_CLASS_NAME}>
            <div className="grid grid-cols-2 gap-x-4 wide:grid-cols-[repeat(auto-fill,minmax(190px,1fr))]">
              {categories.map((category) => (
                <CheckOption
                  key={category.id}
                  id={`modifier-category-${category.id}`}
                  label={category.name}
                  disabled={isSaving || !categoryAssignments}
                  checked={categoryAssignments?.get(category.id)?.has(groupId) ?? false}
                  onCheckedChange={(isAssigned) => setAssigned(isAssigned, { categoryId: category.id })}
                />
              ))}
            </div>
          </FormGroupRow>
        ) : null}
        {products.length > 0 ? (
          <FormGroupRow id="modifier-products" label={t("products.title")} className={ASSIGNMENT_ROW_CLASS_NAME}>
            <div className="grid grid-cols-2 gap-x-4 wide:grid-cols-[repeat(auto-fill,minmax(190px,1fr))]">
              {products.map((product) => (
                <CheckOption
                  key={product.id}
                  id={`modifier-product-${product.id}`}
                  label={product.name}
                  disabled={isSaving || !productAssignments}
                  checked={productAssignments?.get(product.id)?.has(groupId) ?? false}
                  onCheckedChange={(isAssigned) => setAssigned(isAssigned, { productId: product.id })}
                />
              ))}
            </div>
          </FormGroupRow>
        ) : null}
      </FormCard>
    </FormSection>
  );
}

const ASSIGNMENT_ROW_CLASS_NAME = "items-start max-wide:grid-cols-1 max-wide:gap-y-0";
