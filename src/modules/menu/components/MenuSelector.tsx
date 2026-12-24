import { useId } from "react";
import { useTranslation } from "react-i18next";

import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Menu } from "../menu";

interface MenuSelectorProps {
  menus: Menu[];
  selectedMenuId: string | null;
  onSelect: (menuId: string) => void;
}

function MenuSelector({ menus, selectedMenuId, onSelect }: MenuSelectorProps) {
  const { t } = useTranslation("menu");
  const triggerId = useId();

  if (menus.length <= 1) {
    return null;
  }

  return (
    <div className="flex shrink-0 items-center gap-2.5">
      <Label htmlFor={triggerId} className="max-wide:sr-only">
        {t("menuSelector.label")}
      </Label>
      <Select value={selectedMenuId ?? undefined} onValueChange={onSelect}>
        <SelectTrigger id={triggerId} className="w-auto max-w-28 wide:max-w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {menus.map((menu) => (
            <SelectItem key={menu.id} value={menu.id}>
              {menu.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export { MenuSelector };
