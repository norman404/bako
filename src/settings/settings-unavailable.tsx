import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { PaneMessage } from "@/components/ui/PaneMessage";

interface SettingsUnavailableProps {
  onClose: () => void;
}

export function SettingsUnavailable({ onClose }: SettingsUnavailableProps) {
  const { t } = useTranslation("settings");

  return (
    <main role="alert" className="flex h-dvh flex-col bg-surface-raised text-text">
      <div className="h-17 shrink-0" data-tauri-drag-region />
      <PaneMessage icon={TriangleAlert} message={t("window.bootstrapError")} className="pb-17">
        <Button variant="secondary" size="medium" onClick={onClose}>
          {t("window.closeButton")}
        </Button>
      </PaneMessage>
    </main>
  );
}
