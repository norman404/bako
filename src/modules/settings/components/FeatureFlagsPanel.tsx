import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { FormCard, FormSection, SwitchRow } from "@/components/ui/EditorFields";

import { summarizeFeatureFlags } from "../lib/feature-flag-summary";
import { requestSettingsOperation } from "../settings-window-client";
import { SETTINGS_RPC_OPERATION } from "../settings-window-protocol";
import { useSettingsWindowStore } from "../settings-window-store";
import { SettingsPane } from "./SettingsPane";

interface FeatureFlagConfig {
  key: string;
  hasHint?: boolean;
}

interface ModuleConfig {
  id: string;
  flags: FeatureFlagConfig[];
}

const MODULES: ModuleConfig[] = [
  {
    id: "menu",
    flags: [
      { key: "categories_enabled" },
      { key: "multiple_menus_enabled" },
      { key: "modifier_groups_enabled", hasHint: true },
      { key: "promotions_enabled", hasHint: true },
    ],
  },
  {
    id: "shift",
    flags: [{ key: "shift_management_enabled", hasHint: true }],
  },
  {
    id: "printer",
    flags: [
      { key: "comandas_enabled", hasHint: true },
      { key: "receipt_printing_enabled", hasHint: true },
    ],
  },
];

const FLAG_KEYS = MODULES.flatMap((module) => module.flags.map((flag) => flag.key));

export function FeatureFlagsPanel() {
  const { t } = useTranslation("settings");
  const flags = useSettingsWindowStore((state) => state.snapshot?.flags);
  const [isSaving, setIsSaving] = useState(false);

  if (!flags) return null;

  const summary = summarizeFeatureFlags(FLAG_KEYS, flags);

  async function saveFlag(key: string, value: boolean) {
    setIsSaving(true);
    try {
      const updated = await requestSettingsOperation(SETTINGS_RPC_OPERATION.UPDATE_FEATURE_FLAG, { key, value });
      useSettingsWindowStore.getState().applySnapshot(updated);
      toast.success(t("featureFlags.updateSuccess"));
    } catch {
      toast.error(t("featureFlags.updateError"));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <SettingsPane
      title={t("sections.features")}
      detail={
        <p className="shrink-0 text-xs text-text-dim">
          {t("featureFlags.activeCount", { count: summary.enabled, total: summary.total })}
        </p>
      }
    >
      {MODULES.map((module) => (
        <FormSection key={module.id} as="h2" title={t(`featureFlags.modules.${module.id}`)}>
          <FormCard>
            {module.flags.map((flag) => (
              <SwitchRow
                key={flag.key}
                id={`flag-${flag.key}`}
                label={t(`featureFlags.flags.${flag.key}.label`)}
                hint={flag.hasHint ? t(`featureFlags.flags.${flag.key}.hint`) : null}
                checked={flags[flag.key] === true}
                disabled={isSaving}
                onCheckedChange={(checked) => void saveFlag(flag.key, checked)}
              />
            ))}
          </FormCard>
        </FormSection>
      ))}
    </SettingsPane>
  );
}
