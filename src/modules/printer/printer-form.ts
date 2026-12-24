import { compactErrors, hasErrors, type ParsedForm } from "@/lib/form-result";
import type {
  SettingsPrinterDto,
  SettingsPrinterInput,
  SettingsPrinterTestInput,
} from "@/modules/settings/settings-window-entry";

import { DEFAULT_LABEL_LANGUAGE, PRINTER_ROLE, PRINTER_TYPE, type Printer } from "./printer";

interface LabelForm extends Pick<Printer, "labelLanguage"> {
  labelWidthMm: string;
  labelHeightMm: string;
  labelGapMm: string;
}

export interface PrinterForm extends LabelForm, Pick<Printer, "name" | "type" | "address" | "role" | "isDefault"> {}

interface NumberRange {
  min: number;
  max: number;
}

const LABEL_SIZE_RANGE: NumberRange = { min: 10, max: 200 };
const LABEL_GAP_RANGE: NumberRange = { min: 0, max: 50 };

export const DEFAULT_LABEL_FORM: LabelForm = {
  labelWidthMm: "40",
  labelHeightMm: "30",
  labelGapMm: "2",
  labelLanguage: DEFAULT_LABEL_LANGUAGE,
};

export const EMPTY_PRINTER_FORM: PrinterForm = {
  name: "",
  type: PRINTER_TYPE.NETWORK,
  address: "",
  role: PRINTER_ROLE.COMANDA,
  isDefault: false,
  ...DEFAULT_LABEL_FORM,
};

export function printerToForm(printer: SettingsPrinterDto): PrinterForm {
  return {
    name: printer.name,
    type: printer.type,
    address: printer.address,
    role: printer.role,
    isDefault: printer.isDefault,
    labelWidthMm: String(printer.labelWidthMm),
    labelHeightMm: String(printer.labelHeightMm),
    labelGapMm: String(printer.labelGapMm),
    labelLanguage: printer.labelLanguage,
  };
}

function parseWholeNumber(text: string, { min, max }: NumberRange): number | null {
  const digits = text.trim();
  if (!/^\d+$/.test(digits)) return null;

  const value = Number(digits);
  return value >= min && value <= max ? value : null;
}

export function parsePrinterForm(form: PrinterForm): ParsedForm<SettingsPrinterInput> {
  const name = form.name.trim();
  const address = form.address.trim();
  const sizes = form.type === PRINTER_TYPE.LABEL ? form : DEFAULT_LABEL_FORM;
  const labelWidthMm = parseWholeNumber(sizes.labelWidthMm, LABEL_SIZE_RANGE);
  const labelHeightMm = parseWholeNumber(sizes.labelHeightMm, LABEL_SIZE_RANGE);
  const labelGapMm = parseWholeNumber(sizes.labelGapMm, LABEL_GAP_RANGE);
  const errors = compactErrors({
    name: name === "" && "settings:printer.errors.nameRequired",
    address: address === "" && "settings:printer.errors.addressRequired",
    labelWidthMm: labelWidthMm === null && "settings:printer.errors.labelSizeRange",
    labelHeightMm: labelHeightMm === null && "settings:printer.errors.labelSizeRange",
    labelGapMm: labelGapMm === null && "settings:printer.errors.labelGapRange",
  });
  if (hasErrors(errors) || labelWidthMm === null || labelHeightMm === null || labelGapMm === null) {
    return { success: false, errors };
  }

  return {
    success: true,
    input: {
      name,
      type: form.type,
      address,
      role: form.role,
      isDefault: form.role === PRINTER_ROLE.RECEIPT && form.isDefault,
      labelWidthMm,
      labelHeightMm,
      labelGapMm,
      labelLanguage: form.labelLanguage,
    },
  };
}

export function toPrinterTestInput(input: SettingsPrinterInput): SettingsPrinterTestInput {
  const connection = { printerType: input.type, printerAddress: input.address };
  if (input.type !== PRINTER_TYPE.LABEL) return connection;

  return {
    ...connection,
    labelWidthMm: input.labelWidthMm,
    labelHeightMm: input.labelHeightMm,
    labelGapMm: input.labelGapMm,
    labelLanguage: input.labelLanguage,
  };
}
