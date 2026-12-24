import { createInstance } from "i18next";
import { describe, expect, it } from "vitest";

import { resources } from "@/i18n/resources";
import { CommandPrinterNotConfiguredError } from "../errors";
import { translatePrintCommandError } from "./translate-print-command-error";

describe("translatePrintCommandError", () => {
  // CASE: An order is charged and none of its products has a kitchen printer.
  // VALIDATES: The cashier reads the reason in the app language instead of an English message.
  it.each([
    { locale: "es-MX", text: "No hay impresora de comanda configurada para los productos de este pedido." },
    { locale: "en-US", text: "No kitchen printer configured for this order's products." },
  ])("should explain the missing printer in $locale", async ({ locale, text }) => {
    // Arrange
    const i18n = createInstance();
    await i18n.init({ lng: locale, resources });

    // Act
    const message = translatePrintCommandError(new CommandPrinterNotConfiguredError(), i18n.t);

    // Assert
    expect(message).toBe(text);
  });

  // CASE: The printer rejects the kitchen ticket.
  // VALIDATES: The technical detail reported by the printer is kept.
  it("should keep the printer detail when the print itself failed", async () => {
    // Arrange
    const i18n = createInstance();
    await i18n.init({ lng: "es-MX", resources });

    // Act
    const message = translatePrintCommandError(new Error("USB printer error: timeout"), i18n.t);

    // Assert
    expect(message).toBe("USB printer error: timeout");
  });
});
