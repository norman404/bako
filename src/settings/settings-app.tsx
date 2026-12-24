import { useState } from "react";
import { useTranslation } from "react-i18next";

import { NavItem } from "@/components/ui/NavItem";
import { APP_VERSION } from "@/lib/app-version";
import { IS_MAC } from "@/lib/platform";
import { cn } from "@/lib/utils";
import { useSettingsWindowStore } from "@/modules/settings/settings-window-entry";
import { selectSettingsSections } from "@/settings/sections/select-sections";
import { SETTINGS_SECTIONS } from "@/settings/sections/sections";

export function SettingsApp() {
  const { t } = useTranslation("settings");
  const flags = useSettingsWindowStore((state) => state.snapshot?.flags);
  const [selectedEntryId, setSelectedEntryId] = useState("general");
  const entries = selectSettingsSections(SETTINGS_SECTIONS, flags);
  const activeEntry = entries.find((entry) => entry.id === selectedEntryId) ?? entries[0];

  return (
    <div
      data-settings-section={activeEntry?.id}
      className="grid h-dvh grid-cols-[76px_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] overflow-hidden bg-surface text-text wide:grid-cols-[208px_minmax(0,1fr)]"
    >
      <nav
        aria-label={t("window.sectionsAriaLabel")}
        className="flex min-h-0 flex-col bg-pane px-1 pb-4 wide:px-2.5"
      >
        <div className={cn("shrink-0", IS_MAC ? "h-17 short:h-15" : "h-3")} data-tauri-drag-region />
        <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {entries.map((entry) => (
            <NavItem
              key={entry.id}
              icon={entry.icon}
              label={t(entry.labelKey)}
              compact="stacked"
              aria-current={entry.id === activeEntry?.id ? "page" : undefined}
              onClick={() => setSelectedEntryId(entry.id)}
            />
          ))}
        </div>
        <p className="shrink-0 pt-3 text-xs text-text-dim max-wide:text-center max-wide:text-2xs wide:px-3">
          Bako <span className="max-wide:block">{APP_VERSION}</span>
        </p>
      </nav>
      <main className="flex min-h-0 min-w-0 flex-col">
        {activeEntry ? <activeEntry.Component key={activeEntry.id} /> : null}
      </main>
    </div>
  );
}
