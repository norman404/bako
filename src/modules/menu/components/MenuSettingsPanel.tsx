import { Trash2, UtensilsCrossed } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Badge } from "@/components/ui/badge";
import { FormCard, SwitchRow, TextRow } from "@/components/ui/EditorFields";
import { EditorPane } from "@/components/ui/EditorPane";
import { DetailPlaceholder, ListDetail, ListPane, ListRow } from "@/components/ui/ListDetail";
import { NewButton } from "@/components/ui/NewButton";
import { RemoveAction } from "@/components/ui/RemoveAction";
import { useEditorForm } from "@/lib/use-editor-form";
import { useEditorSelection } from "@/lib/use-editor-selection";

import { EMPTY_MENU_FORM, parseMenuForm } from "../lib/menu-form";
import { translateMenuError } from "../lib/translate-menu-error";
import type { Menu } from "../menu";
import { useCreateMenu, useDeleteMenu, useMenus, useUpdateMenu } from "../use-menus";

export function MenuSettingsPanel() {
  const { t } = useTranslation("catalog");
  const menusQuery = useMenus();
  const menus = menusQuery.data ?? [];
  const { selected, editorKey, open } = useEditorSelection(menus, menus[0]);

  return (
    <ListDetail>
      <ListPane
        title={t("menus.title")}
        action={<NewButton text={t("menus.new")} label={t("menus.newTitle")} onClick={() => open(null)} />}
        query={menusQuery}
        empty={menus.length > 0 ? null : { icon: UtensilsCrossed, message: t("menus.empty") }}
      >
        {menus.map((menu) => (
          <ListRow
            key={menu.id}
            isSelected={menu.id === selected?.id}
            title={menu.name}
            trailing={
              menu.isDefault ? (
                <Badge variant="secondary" className={menu.id === selected?.id ? "bg-border-strong" : undefined}>
                  {t("menus.default")}
                </Badge>
              ) : null
            }
            onSelect={() => open(menu.id)}
          />
        ))}
      </ListPane>
      {menusQuery.data ? (
        <MenuEditor key={editorKey} menu={selected} onDone={() => open(null)} />
      ) : (
        <DetailPlaceholder />
      )}
    </ListDetail>
  );
}

interface MenuEditorProps {
  menu: Menu | null;
  onDone: () => void;
}

function MenuEditor({ menu, onDone }: MenuEditorProps) {
  const { t } = useTranslation(["catalog", "errors"]);
  const createMenu = useCreateMenu();
  const updateMenu = useUpdateMenu();
  const deleteMenu = useDeleteMenu();
  const isDefault = menu?.isDefault ?? false;

  const { form, patch, errorOf, saveError, attempt, submit } = useEditorForm({
    idPrefix: "menu",
    initialForm: menu ? { name: menu.name, isDefault: menu.isDefault } : EMPTY_MENU_FORM,
    parse: parseMenuForm,
    save: async (input) => {
      if (menu) await updateMenu.mutateAsync({ id: menu.id, input });
      else await createMenu.mutateAsync(input);
      onDone();
    },
    describeError: (error) => translateMenuError(error, t),
  });

  return (
    <EditorPane
      title={menu?.name ?? t("menus.newTitle")}
      submitLabel={t(menu ? "saveChanges" : "menus.create")}
      isSaving={createMenu.isPending || updateMenu.isPending}
      error={saveError}
      onSubmit={submit}
      removeAction={
        menu ? (
          <RemoveAction
            icon={Trash2}
            label={t("delete")}
            title={t("deleteTitle", { name: menu.name })}
            description={t("menus.deleteDescription")}
            isPending={deleteMenu.isPending}
            isDisabled={isDefault}
            onConfirm={() =>
              attempt(async () => {
                await deleteMenu.mutateAsync(menu.id);
                onDone();
              })
            }
          />
        ) : null
      }
    >
      <FormCard>
        <TextRow
          id="menu-name"
          label={t("name")}
          value={form.name}
          error={errorOf("name")}
          onValueChange={(name) => patch({ name })}
        />
        <SwitchRow
          id="menu-default"
          label={t("menus.isDefault")}
          hint={isDefault ? t("menus.isDefaultHint") : null}
          checked={form.isDefault}
          onCheckedChange={(nextIsDefault) => patch({ isDefault: nextIsDefault })}
        />
      </FormCard>
    </EditorPane>
  );
}
