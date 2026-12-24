import { LoaderCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ActionRow, FormCard, FormSection } from "@/components/ui/EditorFields";
import { FieldError } from "@/components/ui/FieldError";
import { APP_VERSION } from "@/lib/app-version";
import { SETTINGS_UPDATE_STATUS, useSettingsWindowUpdater } from "@/modules/settings/settings-window-entry";

export function UpdateSettingsPanel() {
  const { t } = useTranslation("updater");

  return (
    <FormSection as="h2" title={t("panel.title")}>
      <FormCard>
        <ActionRow label={t("panel.currentVersionLabel")}>
          <span className="font-medium text-text-muted">{APP_VERSION}</span>
        </ActionRow>
        <UpdateStatusRow />
      </FormCard>
    </FormSection>
  );
}

function UpdateStatusRow() {
  const { t } = useTranslation("updater");
  const { status, checkForUpdates, downloadAndInstall, relaunch } = useSettingsWindowUpdater();

  async function run(action: () => Promise<void>) {
    try {
      await action();
    } catch {
      toast.error(t("panel.genericError"));
    }
  }

  switch (status.kind) {
    case SETTINGS_UPDATE_STATUS.IDLE:
      return (
        <ActionRow label={t("panel.upToDate")}>
          <Button variant="secondary" size="medium" onClick={() => void run(checkForUpdates)}>
            {t("panel.checkButton")}
          </Button>
        </ActionRow>
      );
    case SETTINGS_UPDATE_STATUS.CHECKING:
      return (
        <ActionRow label={t("panel.checking")}>
          <Button variant="secondary" size="medium" disabled>
            <LoaderCircle className="size-[18px] animate-spin" aria-hidden="true" />
            {t("panel.checkButton")}
          </Button>
        </ActionRow>
      );
    case SETTINGS_UPDATE_STATUS.AVAILABLE:
      return (
        <ActionRow label={t("panel.updateAvailable", { version: status.version })}>
          <Button size="medium" onClick={() => void run(downloadAndInstall)}>
            {t("panel.downloadAndInstall")}
          </Button>
        </ActionRow>
      );
    case SETTINGS_UPDATE_STATUS.DOWNLOADING:
      return (
        <div className="pb-3">
          <ActionRow label={t("panel.downloading")}>
            <span className="font-semibold">{status.progress.percentage}%</span>
          </ActionRow>
          <div
            role="progressbar"
            aria-label={t("panel.downloading")}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={status.progress.percentage}
            className="h-1.5 overflow-hidden rounded-full bg-pane"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-200"
              style={{ width: `${status.progress.percentage}%` }}
            />
          </div>
        </div>
      );
    case SETTINGS_UPDATE_STATUS.READY_TO_INSTALL:
      return (
        <ActionRow label={t("panel.readyToRestart", { version: status.version })}>
          <Button size="medium" onClick={() => void run(relaunch)}>
            {t("panel.restart")}
          </Button>
        </ActionRow>
      );
    case SETTINGS_UPDATE_STATUS.ERROR:
      return (
        <ActionRow label={<FieldError message={t("panel.genericError")} />}>
          <Button variant="secondary" size="medium" onClick={() => void run(checkForUpdates)}>
            {t("panel.tryAgain")}
          </Button>
        </ActionRow>
      );
  }
}
