import { describe, expect, it } from "vitest";

import type { SettingsPrinterDto } from "@/modules/settings/settings-window-entry";

import {
  EMPTY_PRINTER_FORM,
  parsePrinterForm,
  printerToForm,
  toPrinterTestInput,
  type PrinterForm,
} from "./printer-form";

const NETWORK_FORM: PrinterForm = { ...EMPTY_PRINTER_FORM, name: "Cocina", address: "192.168.1.50:9100" };
const LABEL_FORM: PrinterForm = {
  ...EMPTY_PRINTER_FORM,
  name: "Etiquetas",
  type: "label",
  address: "0A5F:0187",
  labelWidthMm: "50",
  labelHeightMm: "25",
  labelGapMm: "3",
  labelLanguage: "zpl",
};
const LABEL_PRINTER: SettingsPrinterDto = {
  id: "etiquetas",
  name: "Etiquetas",
  type: "label",
  address: "0A5F:0187",
  role: "receipt",
  isDefault: true,
  labelWidthMm: 50,
  labelHeightMm: 25,
  labelGapMm: 0,
  labelLanguage: "zpl",
  labelOrientation: "landscape",
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
  deletedAt: null,
};

describe("parsePrinterForm", () => {
  // CASE: A new printer with only its name and address typed, with spaces around them
  // VALIDATES: It is saved trimmed, as a kitchen printer that is not the default, with the standard label sizes
  it("should save a trimmed network printer when only the name and the address were typed", () => {
    // Arrange
    const form = { ...EMPTY_PRINTER_FORM, name: " Cocina ", address: " 192.168.1.50:9100 " };

    // Act
    const result = parsePrinterForm(form);

    // Assert
    expect(result).toEqual({
      success: true,
      input: {
        name: "Cocina",
        type: "network",
        address: "192.168.1.50:9100",
        role: "comanda",
        isDefault: false,
        labelWidthMm: 40,
        labelHeightMm: 30,
        labelGapMm: 2,
        labelLanguage: "tspl",
      },
    });
  });

  // CASE: Only spaces were typed
  // VALIDATES: Name and address are required, each with its own message
  it("should require the name and the address when they are blank", () => {
    // Arrange
    const form = { ...EMPTY_PRINTER_FORM, name: " ", address: "  " };

    // Act
    const result = parsePrinterForm(form);

    // Assert
    expect(result).toEqual({
      success: false,
      errors: { name: "settings:printer.errors.nameRequired", address: "settings:printer.errors.addressRequired" },
    });
  });

  // CASE: The printer of the sales receipts is marked as the default one
  // VALIDATES: The mark is saved for the receipt role
  it("should keep the default mark when the printer prints receipts", () => {
    // Arrange
    const form: PrinterForm = { ...NETWORK_FORM, role: "receipt", isDefault: true };

    // Act
    const result = parsePrinterForm(form);

    // Assert
    expect(result).toMatchObject({ success: true, input: { role: "receipt", isDefault: true } });
  });

  // CASE: The default receipt printer is changed to print kitchen tickets
  // VALIDATES: The hidden mark is dropped, because the domain rejects a default kitchen printer
  it("should drop the default mark when the printer stops printing receipts", () => {
    // Arrange
    const form: PrinterForm = { ...NETWORK_FORM, role: "comanda", isDefault: true };

    // Act
    const result = parsePrinterForm(form);

    // Assert
    expect(result).toMatchObject({ success: true, input: { role: "comanda", isDefault: false } });
  });

  // CASE: The smallest and the largest label, and one typed with spaces
  // VALIDATES: Both limits are valid and a gap of 0 is saved as 0, not as the default
  it.each([
    { typed: ["10", "10", "0"], saved: [10, 10, 0] },
    { typed: ["200", "200", "50"], saved: [200, 200, 50] },
    { typed: [" 40 ", " 30 ", " 2 "], saved: [40, 30, 2] },
  ])("should save the label sizes when they are $typed", ({ typed, saved }) => {
    // Arrange
    const [labelWidthMm, labelHeightMm, labelGapMm] = typed;
    const form = { ...LABEL_FORM, labelWidthMm, labelHeightMm, labelGapMm };

    // Act
    const result = parsePrinterForm(form);

    // Assert
    expect(result).toMatchObject({
      success: true,
      input: { labelWidthMm: saved[0], labelHeightMm: saved[1], labelGapMm: saved[2], labelLanguage: "zpl" },
    });
  });

  // CASE: A label width or height outside 10 to 200, or that is not a whole number
  // VALIDATES: Each wrong size gets the message with its range
  it.each(["9", "201", "", "  ", "12.5", "12,5", "-40", "1e2", "40mm"])(
    "should reject the width and the height when they are '%s'",
    (size) => {
      // Arrange
      const form = { ...LABEL_FORM, labelWidthMm: size, labelHeightMm: size };

      // Act
      const result = parsePrinterForm(form);

      // Assert
      expect(result).toEqual({
        success: false,
        errors: {
          labelWidthMm: "settings:printer.errors.labelSizeRange",
          labelHeightMm: "settings:printer.errors.labelSizeRange",
        },
      });
    },
  );

  // CASE: A gap outside 0 to 50, or that is not a whole number
  // VALIDATES: The gap gets the message with its own range
  it.each(["51", "-1", "", " ", "0.5", "dos"])("should reject the gap when it is '%s'", (labelGapMm) => {
    // Arrange
    const form = { ...LABEL_FORM, labelGapMm };

    // Act
    const result = parsePrinterForm(form);

    // Assert
    expect(result).toEqual({
      success: false,
      errors: { labelGapMm: "settings:printer.errors.labelGapRange" },
    });
  });

  // CASE: Every field of a label printer is wrong
  // VALIDATES: The errors come in the order of the screen, so the focus goes to the topmost field
  it("should list the errors from top to bottom when several fields are wrong", () => {
    // Arrange
    const form = { ...LABEL_FORM, name: "", address: "", labelWidthMm: "", labelHeightMm: "", labelGapMm: "" };

    // Act
    const result = parsePrinterForm(form);

    // Assert
    expect(result.success ? [] : Object.keys(result.errors)).toEqual([
      "name",
      "address",
      "labelWidthMm",
      "labelHeightMm",
      "labelGapMm",
    ]);
  });

  // CASE: A USB or network printer whose hidden label sizes are wrong
  // VALIDATES: Sizes nobody can see do not block the save, and the standard ones are sent
  it.each(["usb", "network"] as const)("should ignore the label sizes when the connection is %s", (type) => {
    // Arrange
    const form = { ...LABEL_FORM, type, labelWidthMm: "", labelHeightMm: "999", labelGapMm: "x" };

    // Act
    const result = parsePrinterForm(form);

    // Assert
    expect(result).toMatchObject({
      success: true,
      input: { type, labelWidthMm: 40, labelHeightMm: 30, labelGapMm: 2 },
    });
  });
});

describe("printerToForm", () => {
  // CASE: A saved label printer without gap is opened
  // VALIDATES: The form shows every saved value, and the gap as 0
  it("should show the saved values when a printer is opened", () => {
    // Arrange
    const printer = LABEL_PRINTER;

    // Act
    const form = printerToForm(printer);

    // Assert
    expect(form).toEqual({
      name: "Etiquetas",
      type: "label",
      address: "0A5F:0187",
      role: "receipt",
      isDefault: true,
      labelWidthMm: "50",
      labelHeightMm: "25",
      labelGapMm: "0",
      labelLanguage: "zpl",
    });
  });
});

describe("toPrinterTestInput", () => {
  const printer = {
    name: "Prueba",
    role: "comanda",
    labelWidthMm: 50,
    labelHeightMm: 25,
    labelGapMm: 0,
    labelLanguage: "zpl",
  } as const;

  // CASE: A label printer is tested
  // VALIDATES: The test label is printed with the sizes and the language of the form
  it("should send the label sizes when a label printer is tested", () => {
    // Arrange
    const input = { ...printer, type: "label", address: "0A5F:0187" } as const;

    // Act
    const testInput = toPrinterTestInput(input);

    // Assert
    expect(testInput).toEqual({
      printerType: "label",
      printerAddress: "0A5F:0187",
      labelWidthMm: 50,
      labelHeightMm: 25,
      labelGapMm: 0,
      labelLanguage: "zpl",
    });
  });

  // CASE: A network printer is tested
  // VALIDATES: Only the connection is sent
  it("should send only the connection when the printer does not print labels", () => {
    // Arrange
    const input = { ...printer, type: "network", address: "192.168.1.50:9100" } as const;

    // Act
    const testInput = toPrinterTestInput(input);

    // Assert
    expect(testInput).toEqual({ printerType: "network", printerAddress: "192.168.1.50:9100" });
  });
});
