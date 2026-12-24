import { Printer as PrinterIcon } from "lucide-react";
import { useTranslation } from "react-i18next";

import { DetailPlaceholder, ListDetail, ListPane, ListRow } from "@/components/ui/ListDetail";
import { NewButton } from "@/components/ui/NewButton";
import { useEditorSelection } from "@/lib/use-editor-selection";
import { cn } from "@/lib/utils";
import {
  useSettingsWindowPrinters,
  useSettingsWindowStore,
  type SettingsPrinterDto,
} from "@/modules/settings/settings-window-entry";

import { ComandaHeaderForm } from "./ComandaHeaderForm";
import { CONNECTION_ICON } from "./connection-icon";
import { PRINTER_ROLE } from "./printer";
import { PrinterEditor } from "./PrinterEditor";

export function PrinterSettingsPanel() {
  const { t } = useTranslation("settings");
  const comandasEnabled = useSettingsWindowStore((state) => state.snapshot?.flags.comandas_enabled ?? false);
  const printersQuery = useSettingsWindowPrinters();
  const printers = printersQuery.data ?? [];
  const { selected, editorKey, open } = useEditorSelection(printers, printers[0]);

  return (
    <ListDetail>
      <ListPane
        title={t("settings:printer.title")}
        action={
          <NewButton
            text={t("settings:printer.newButton")}
            label={t("settings:printer.createTitle")}
            onClick={() => open(null)}
          />
        }
        query={printersQuery}
        empty={printers.length > 0 ? null : { icon: PrinterIcon, message: t("settings:printer.emptyState") }}
        footer={comandasEnabled ? <ComandaHeaderForm /> : null}
      >
        {printers.map((printer) => (
          <PrinterRow
            key={printer.id}
            printer={printer}
            isSelected={printer.id === selected?.id}
            onSelect={() => open(printer.id)}
          />
        ))}
      </ListPane>
      {printersQuery.data ? (
        <PrinterEditor key={editorKey} printer={selected} onDone={() => open(null)} />
      ) : (
        <DetailPlaceholder />
      )}
    </ListDetail>
  );
}

interface PrinterRowProps {
  printer: SettingsPrinterDto;
  isSelected: boolean;
  onSelect: () => void;
}

function PrinterRow({ printer, isSelected, onSelect }: PrinterRowProps) {
  const { t } = useTranslation("settings");
  const ConnectionIcon = CONNECTION_ICON[printer.type];

  return (
    <ListRow
      isSelected={isSelected}
      leading={
        <span
          aria-hidden="true"
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-control",
            isSelected ? "bg-border-strong text-text" : "bg-tile text-text-secondary",
          )}
        >
          <ConnectionIcon className="size-[18px]" />
        </span>
      }
      title={printer.name}
      detail={
        printer.address.trim() === "" ? (
          <span className="text-warning">{t("settings:printer.missingAddress")}</span>
        ) : (
          <span className="block max-wide:w-max max-wide:max-w-47 [overflow-wrap:anywhere]">{printer.address}</span>
        )
      }
      trailing={
        <span
          className={cn(
            "shrink-0 text-xs max-wide:mt-[3px] max-wide:self-start",
            isSelected ? "text-text-muted" : "text-text-dim",
          )}
        >
          {t(printer.role === PRINTER_ROLE.RECEIPT ? "settings:printer.roleReceipt" : "settings:printer.roleComanda")}
        </span>
      }
      onSelect={onSelect}
    />
  );
}
