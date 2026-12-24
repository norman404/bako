import { invoke } from "@tauri-apps/api/core";
import { describe, expect, it, vi } from "vitest";

import { i18n } from "@/i18n/i18n-instance";
import { resources } from "@/i18n/resources";
import { printerSettingsService } from "./settings-service";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn(async () => undefined) }));

describe("printerSettingsService.test", () => {
  // CASE: The operator tests a printer from the Settings window with the app in Spanish and in English.
  // VALIDATES: The test page is sent with its texts in the language of the main window.
  it.each([
    { locale: "es-MX", labels: { title: "PRUEBA", message: "Conexión correcta" } },
    { locale: "en-US", labels: { title: "TEST", message: "Printer connection OK" } },
  ])("should send the test page labels in $locale", async ({ locale, labels }) => {
    // Arrange
    await i18n.init({ lng: locale, resources });

    // Act
    await printerSettingsService.test({ printerType: "network", printerAddress: "192.168.1.100:9100" });

    // Assert
    expect(invoke).toHaveBeenLastCalledWith("test_printer", { input: expect.objectContaining({ labels }) });
  });
});
