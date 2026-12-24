import { createInstance } from "i18next";
import { describe, expect, it } from "vitest";

import { resources } from "@/i18n/resources";
import { getKitchenCommandLabels } from "./lib/print-labels";
import type { PrintCommandOptions } from "./print-command";
import { buildPrintCommandPayload } from "./print-command.adapter";

const INPUT: PrintCommandOptions = {
  orderName: "Mesa 4",
  headerText: "COMANDA",
  items: [],
  destination: {
    printerType: "label",
    printerAddress: "1234:5678",
  },
};

describe("buildPrintCommandPayload", () => {
  // CASE: A named order is sent to a product printer.
  // VALIDATES: The Tauri command payload carries the order name separately from the kitchen header.
  it("should include the order name in the product print payload when sending a named order", () => {
    // Arrange
    // Act
    const payload = buildPrintCommandPayload(INPUT, { name: "Nombre" });

    // Assert
    expect(payload.orderName).toBe("Mesa 4");
    expect(payload.headerText).toBe("COMANDA");
  });

  // CASE: The same kitchen ticket is sent with the app in Spanish and in English.
  // VALIDATES: The payload carries the name label in the app language.
  it.each([
    { locale: "es-MX", name: "Nombre" },
    { locale: "en-US", name: "Name" },
  ])("should carry the name label in $locale", async ({ locale, name }) => {
    // Arrange
    const i18n = createInstance();
    await i18n.init({ lng: locale, resources });

    // Act
    const payload = buildPrintCommandPayload(INPUT, getKitchenCommandLabels(i18n.t));

    // Assert
    expect(payload.labels).toEqual({ name });
  });
});
