import { useMutation } from "@tanstack/react-query";
import { Archive, LoaderCircle, Printer as PrinterIcon, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { fieldErrorId, FormCard, FormGroupRow, FormRow, SwitchRow, TextRow } from "@/components/ui/EditorFields";
import { EditorPane } from "@/components/ui/EditorPane";
import { Input } from "@/components/ui/input";
import { RemoveAction } from "@/components/ui/RemoveAction";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useEditorForm } from "@/lib/use-editor-form";
import {
  listSettingsWindowUsbPrinters,
  testSettingsWindowPrinter,
  useArchiveSettingsWindowPrinter,
  useCreateSettingsWindowPrinter,
  useUpdateSettingsWindowPrinter,
  type SettingsPrinterDto,
  type SettingsPrinterInput,
} from "@/modules/settings/settings-window-entry";

import { CONNECTION_ICON } from "./connection-icon";
import {
  PRINTER_LABEL_LANGUAGE,
  PRINTER_ROLE,
  PRINTER_TYPE,
  type LabelLanguage,
  type PrinterRole,
  type PrinterType,
} from "./printer";
import {
  DEFAULT_LABEL_FORM,
  EMPTY_PRINTER_FORM,
  parsePrinterForm,
  printerToForm,
  toPrinterTestInput,
  type PrinterForm,
} from "./printer-form";
import { translatePrinterError } from "./translate-printer-error";

interface PrinterEditorProps {
  printer: SettingsPrinterDto | null;
  onDone: () => void;
}

export function PrinterEditor({ printer, onDone }: PrinterEditorProps) {
  const { t } = useTranslation(["settings", "errors"]);
  const createPrinter = useCreateSettingsWindowPrinter();
  const updatePrinter = useUpdateSettingsWindowPrinter();
  const archivePrinter = useArchiveSettingsWindowPrinter();

  const { form, patch, errorOf, saveError, attempt, validate, submit } = useEditorForm({
    idPrefix: "printer",
    initialForm: printer ? printerToForm(printer) : EMPTY_PRINTER_FORM,
    parse: parsePrinterForm,
    save: async (input) => {
      if (printer) await updatePrinter.mutateAsync({ id: printer.id, input });
      else await createPrinter.mutateAsync(input);
      onDone();
    },
    describeError: (error) => translatePrinterError(error, t),
  });

  return (
    <EditorPane
      title={printer?.name ?? t("settings:printer.createTitle")}
      submitLabel={t(printer ? "settings:printer.saveButton" : "settings:printer.createButton")}
      isSaving={createPrinter.isPending || updatePrinter.isPending}
      error={saveError}
      onSubmit={submit}
      removeAction={
        printer ? (
          <RemoveAction
            icon={Archive}
            label={t("settings:printer.archiveButton")}
            title={t("settings:printer.archiveTitle", { name: printer.name })}
            description={t("settings:printer.archiveDescription")}
            isPending={archivePrinter.isPending}
            onConfirm={() =>
              attempt(async () => {
                await archivePrinter.mutateAsync(printer.id);
                onDone();
              })
            }
          />
        ) : null
      }
      secondaryAction={printer ? <TestButton isDisabled={form.address.trim() === ""} validate={validate} /> : null}
    >
      <FormCard>
        <TextRow
          id="printer-name"
          label={t("settings:printer.nameLabel")}
          value={form.name}
          error={errorOf("name")}
          placeholder={t("settings:printer.namePlaceholder")}
          onValueChange={(name) => patch({ name })}
        />
        <FormGroupRow id="printer-role" label={t("settings:printer.roleLabel")} className="*:self-center">
          <SegmentedControl
            activeValue={form.role}
            onSelect={(role) => patch({ role: role as PrinterRole })}
            options={[
              { value: PRINTER_ROLE.RECEIPT, label: t("settings:printer.roleReceipt") },
              { value: PRINTER_ROLE.COMANDA, label: t("settings:printer.roleComanda") },
            ]}
          />
        </FormGroupRow>
        {form.role === PRINTER_ROLE.RECEIPT ? (
          <SwitchRow
            id="printer-isDefault"
            label={t("settings:printer.defaultLabel")}
            checked={form.isDefault}
            onCheckedChange={(isDefault) => patch({ isDefault })}
          />
        ) : null}
      </FormCard>

      <ConnectionCard form={form} addressError={errorOf("address")} onChange={patch} />

      {form.type === PRINTER_TYPE.LABEL ? <LabelCard form={form} errorOf={errorOf} onChange={patch} /> : null}
    </EditorPane>
  );
}

interface TestButtonProps {
  isDisabled: boolean;
  validate: () => SettingsPrinterInput | null;
}

function TestButton({ isDisabled, validate }: TestButtonProps) {
  const { t } = useTranslation("settings");
  const test = useMutation({
    mutationFn: (input: SettingsPrinterInput) => testSettingsWindowPrinter({ input: toPrinterTestInput(input) }),
    networkMode: "always",
    onSuccess: () => toast.success(t("settings:printer.testSuccess")),
    onError: () => toast.error(t("settings:printer.testError")),
  });

  function handleClick() {
    const input = validate();
    if (input) test.mutate(input);
  }

  return (
    <Button variant="secondary" size="medium" disabled={isDisabled || test.isPending} onClick={handleClick}>
      {test.isPending ? <BusyIcon /> : <PrinterIcon className="size-[18px]" aria-hidden="true" />}
      {t(test.isPending ? "settings:printer.testButtonTesting" : "settings:printer.testButton")}
    </Button>
  );
}

interface CardProps {
  form: PrinterForm;
  onChange: (changes: Partial<PrinterForm>) => void;
}

interface ConnectionCardProps extends CardProps {
  addressError: string | null;
}

function ConnectionCard({ form, addressError, onChange }: ConnectionCardProps) {
  const { t } = useTranslation("settings");
  const scan = useMutation({ mutationFn: () => listSettingsWindowUsbPrinters(), networkMode: "always" });
  const detected = scan.data ?? [];
  const isNetwork = form.type === PRINTER_TYPE.NETWORK;

  function handleConnectionSelect(type: PrinterType) {
    if (type === form.type) return;
    scan.reset();
    onChange({ ...DEFAULT_LABEL_FORM, type, address: "" });
  }

  function handleScan() {
    scan.mutate(undefined, {
      onSuccess: (printers) => {
        if (printers.length === 0) toast.error(t("settings:printer.scanUsbNoneFound"));
        if (printers.length !== 1) return;

        const [{ address }] = printers;
        onChange({ address });
        toast.success(t("settings:printer.scanUsbAutoSelected"), { description: address });
      },
      onError: () => toast.error(t("settings:printer.scanUsbError")),
    });
  }

  return (
    <FormCard>
      <FormGroupRow id="printer-type" label={t("settings:printer.typeLabel")} className="*:self-center">
        <SegmentedControl
          activeValue={form.type}
          onSelect={(type) => handleConnectionSelect(type as PrinterType)}
          options={[
            { value: PRINTER_TYPE.NETWORK, label: t("settings:printer.typeNetwork"), icon: CONNECTION_ICON.network },
            { value: PRINTER_TYPE.USB, label: t("settings:printer.typeUsb"), icon: CONNECTION_ICON.usb },
            { value: PRINTER_TYPE.LABEL, label: t("settings:printer.typeLabelPrinter"), icon: CONNECTION_ICON.label },
          ]}
          className="max-wide:[&_svg]:hidden"
        />
      </FormGroupRow>
      <FormRow
        id="printer-address"
        label={t(isNetwork ? "settings:printer.addressLabelNetwork" : "settings:printer.addressLabelUsb")}
        error={addressError}
        note={
          isNetwork ? null : (
            <Button variant="secondary" size="medium" disabled={scan.isPending} onClick={handleScan} className="mt-1.5">
              {scan.isPending ? <BusyIcon /> : <Search className="size-[18px]" aria-hidden="true" />}
              {t(scan.isPending ? "settings:printer.scanUsbButtonScanning" : "settings:printer.scanUsbButton")}
            </Button>
          )
        }
      >
        <Input
          id="printer-address"
          value={form.address}
          autoComplete="off"
          placeholder={t(
            isNetwork ? "settings:printer.addressPlaceholderNetwork" : "settings:printer.addressPlaceholderUsb",
          )}
          onChange={(event) => onChange({ address: event.currentTarget.value })}
          aria-invalid={addressError ? true : undefined}
          aria-describedby={addressError ? fieldErrorId("printer-address") : undefined}
          className="aria-invalid:border-danger"
        />
      </FormRow>
      {detected.length > 1 ? (
        <FormRow id="printer-detected" label={t("settings:printer.scanUsbDetected")}>
          <Select
            value={detected.some(({ address }) => address === form.address) ? form.address : ""}
            onValueChange={(address) => onChange({ address })}
          >
            <SelectTrigger id="printer-detected">
              <SelectValue placeholder={t("settings:printer.scanUsbSelectPlaceholder")} />
            </SelectTrigger>
            <SelectContent>
              {detected.map(({ name, address }) => (
                <SelectItem key={address} value={address}>
                  {name} ({address})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormRow>
      ) : null}
    </FormCard>
  );
}

interface LabelCardProps extends CardProps {
  errorOf: (field: string) => string | null;
}

function LabelCard({ form, errorOf, onChange }: LabelCardProps) {
  const { t } = useTranslation("settings");

  return (
    <FormCard>
      <TextRow
        id="printer-labelWidthMm"
        label={t("settings:printer.labelWidthMm")}
        value={form.labelWidthMm}
        error={errorOf("labelWidthMm")}
        suffix="mm"
        inputMode="numeric"
        className="w-40"
        onValueChange={(labelWidthMm) => onChange({ labelWidthMm })}
      />
      <TextRow
        id="printer-labelHeightMm"
        label={t("settings:printer.labelHeightMm")}
        value={form.labelHeightMm}
        error={errorOf("labelHeightMm")}
        suffix="mm"
        inputMode="numeric"
        className="w-40"
        onValueChange={(labelHeightMm) => onChange({ labelHeightMm })}
      />
      <TextRow
        id="printer-labelGapMm"
        label={t("settings:printer.labelGapMm")}
        value={form.labelGapMm}
        error={errorOf("labelGapMm")}
        suffix="mm"
        inputMode="numeric"
        className="w-40"
        onValueChange={(labelGapMm) => onChange({ labelGapMm })}
      />
      <FormRow id="printer-labelLanguage" label={t("settings:printer.labelLanguageLabel")}>
        <Select
          value={form.labelLanguage}
          onValueChange={(labelLanguage) => onChange({ labelLanguage: labelLanguage as LabelLanguage })}
        >
          <SelectTrigger id="printer-labelLanguage" className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.values(PRINTER_LABEL_LANGUAGE).map((language) => (
              <SelectItem key={language} value={language}>
                {language.toUpperCase()}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormRow>
    </FormCard>
  );
}

function BusyIcon() {
  return <LoaderCircle className="size-[18px] animate-spin motion-reduce:animate-none" aria-hidden="true" />;
}
