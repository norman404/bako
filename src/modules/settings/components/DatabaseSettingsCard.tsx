import { Copy, Download, Upload } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ActionRow, FormCard, FormSection } from "@/components/ui/EditorFields";

import { useSettingsWindowDatabaseBackup } from "../use-settings-window-database-backup";

function notifyOperationError(error: unknown, message: string): void {
  console.error("Database backup operation failed", error);
  toast.error(message);
}

export function DatabaseSettingsCard() {
  const { t } = useTranslation("settings");
  const [restoreSource, setRestoreSource] = useState<string | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const {
    info,
    isInfoLoading,
    isBusy,
    isRestoring,
    chooseRestoreSource,
    requestExport,
    requestRestore,
  } = useSettingsWindowDatabaseBackup();

  async function handleExport() {
    try {
      const exported = await requestExport();
      if (exported) {
        toast.success(t("database.exportSuccess"));
      }
    } catch (error) {
      notifyOperationError(error, t("database.operationError"));
    }
  }

  async function handleChooseRestoreSource() {
    if (isBusy) return;

    try {
      const source = await chooseRestoreSource();
      if (source) {
        setRestoreSource(source);
        setIsConfirmOpen(true);
      }
    } catch (error) {
      notifyOperationError(error, t("database.operationError"));
    }
  }

  async function handleRestore() {
    if (!restoreSource) return;

    setIsConfirmOpen(false);
    try {
      const restored = await requestRestore(restoreSource);
      if (restored) {
        toast.success(t("database.restoreSuccess"));
      }
    } catch (error) {
      notifyOperationError(error, t("database.operationError"));
    } finally {
      setRestoreSource(null);
    }
  }

  async function handleCopyPath() {
    if (!info?.path || !navigator.clipboard) return;

    try {
      await navigator.clipboard.writeText(info.path);
      toast.success(t("database.copySuccess"));
    } catch (error) {
      notifyOperationError(error, t("database.operationError"));
    }
  }

  return (
    <FormSection as="h2" title={t("database.title")}>
      <FormCard>
        <ActionRow
          label={
            <>
              {t("database.locationLabel")}
              <span className="block select-text break-all text-sm font-[450] text-text-dim">
                {info?.path ?? t(isInfoLoading ? "database.loading" : "database.locationUnavailable")}
              </span>
            </>
          }
        >
          <Button
            variant="ghost"
            size="icon"
            className="-mr-3"
            aria-label={t("database.copyPathAriaLabel")}
            onClick={() => void handleCopyPath()}
            disabled={isBusy || !info?.path}
          >
            <Copy className="size-[18px]" aria-hidden="true" />
          </Button>
        </ActionRow>
        <ActionRow label={t("database.exportLabel")}>
          <Button
            variant="secondary"
            size="medium"
            onClick={() => void handleExport()}
            disabled={isBusy || isInfoLoading}
          >
            <Download className="size-[18px]" aria-hidden="true" />
            {t("database.exportButton")}
          </Button>
        </ActionRow>
        <ActionRow label={t("database.restoreLabel")}>
          <Button
            variant="danger-ghost"
            size="medium"
            className="-mr-4"
            aria-label={isRestoring ? undefined : t("database.restoreAriaLabel")}
            onClick={() => void handleChooseRestoreSource()}
            disabled={isBusy}
          >
            <Upload className="size-[18px]" aria-hidden="true" />
            {t(isRestoring ? "database.restoring" : "database.restoreButton")}
          </Button>
        </ActionRow>
      </FormCard>

      <ConfirmDialog
        open={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
        title={t("database.restoreConfirmTitle")}
        description={t("database.restoreConfirmDescription")}
        confirmLabel={t("database.restoreButton")}
        confirmVariant="danger"
        confirmIcon={Upload}
        isLoading={isBusy}
        onConfirm={() => void handleRestore()}
      />
    </FormSection>
  );
}
