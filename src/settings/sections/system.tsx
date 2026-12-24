import { HardDrive } from "lucide-react";
import { useTranslation } from "react-i18next";

import {
  NAVIGATION_GROUP,
  NAVIGATION_SURFACE,
  type ModuleNavigationEntry,
} from "@/app/module-manifest";
import { DatabaseSettingsCard, SettingsPane } from "@/modules/settings/settings-window-entry";
import { UpdateSettingsPanel } from "@/modules/updater/settings-window-entry";

function SystemSettingsPanel() {
  const { t } = useTranslation("settings");

  return (
    <SettingsPane title={t("sections.system")}>
      <DatabaseSettingsCard />
      <UpdateSettingsPanel />
    </SettingsPane>
  );
}

export const SYSTEM_SECTION: ModuleNavigationEntry = {
  id: "system",
  surface: NAVIGATION_SURFACE.SETTINGS,
  group: NAVIGATION_GROUP.SYSTEM,
  order: 10,
  labelKey: "settings:sections.system",
  icon: HardDrive,
  Component: SystemSettingsPanel,
};
