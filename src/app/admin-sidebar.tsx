import { ArrowLeft, Settings } from "lucide-react";
import { useTranslation } from "react-i18next";

import { NAVIGATION_GROUP, type ModuleNavigationEntry } from "@/app/module-manifest";
import { NavItem } from "@/components/ui/NavItem";
import { IS_MAC } from "@/lib/platform";
import { cn } from "@/lib/utils";

const ADMIN_GROUPS = [
  { id: NAVIGATION_GROUP.OPERATIONS, labelKey: "sidebar.operations" },
  { id: NAVIGATION_GROUP.CATALOG, labelKey: "sidebar.catalog" },
  { id: NAVIGATION_GROUP.PEOPLE, labelKey: "sidebar.people" },
] as const;

interface AdminSidebarProps {
  entries: ModuleNavigationEntry[];
  activeEntryId: string | undefined;
  onSelect: (entryId: string) => void;
  onOpenPos: () => void;
  onOpenSettings: () => void;
}

export function AdminSidebar({ entries, activeEntryId, onSelect, onOpenPos, onOpenSettings }: AdminSidebarProps) {
  const { t } = useTranslation("admin");

  return (
    <nav aria-label={t("sidebar.ariaLabel")} className="flex min-h-0 flex-col bg-pane px-3 pb-3 wide:px-2.5">
      <div className={cn("shrink-0", IS_MAC ? "h-17 short:h-15" : "h-3")} data-tauri-drag-region />
      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <NavItem icon={ArrowLeft} label={t("sidebar.pos")} onClick={onOpenPos} />
        {ADMIN_GROUPS.map((group) => {
          const groupEntries = entries.filter((entry) => entry.group === group.id);
          if (groupEntries.length === 0) return null;
          return (
            <div key={group.id} className="grid gap-0.5 pt-5 max-wide:pt-3">
              <h2 className="px-3 pb-1.5 text-xs font-medium text-text-dim max-wide:sr-only">{t(group.labelKey)}</h2>
              {groupEntries.map((entry) => (
                <NavItem
                  key={entry.id}
                  icon={entry.icon}
                  label={t(entry.labelKey)}
                  aria-current={entry.id === activeEntryId ? "page" : undefined}
                  onClick={() => onSelect(entry.id)}
                />
              ))}
            </div>
          );
        })}
      </div>
      <div className="shrink-0 pt-3">
        <NavItem icon={Settings} label={t("sidebar.settings")} onClick={onOpenSettings} />
      </div>
    </nav>
  );
}
