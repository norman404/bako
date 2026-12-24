import { QueryClientProvider } from "@tanstack/react-query";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { createRoot } from "react-dom/client";

import { Toaster } from "@/components/ui/Toaster";
import { I18nProvider, i18n, initI18n } from "@/i18n";
import { createQueryClient } from "@/lib/create-query-client";
import {
  initializeSettingsWindowClient,
  wireSettingsWindowI18n,
} from "@/modules/settings/settings-window-entry";

import { SettingsApp } from "./settings-app";
import { SettingsUnavailable } from "./settings-unavailable";

import "@/styles/app.css";

const queryClient = createQueryClient();
const rootElement = document.getElementById("settings-root");

if (!rootElement) {
  throw new Error("Root element #settings-root not found");
}

const root = createRoot(rootElement);

function setSettingsWindowTitle(): Promise<void> {
  document.documentElement.lang = i18n.language;
  return getCurrentWebviewWindow().setTitle(`Bako — ${i18n.t("settings:window.title")}`);
}

async function bootstrap() {
  await initI18n();
  const snapshot = await initializeSettingsWindowClient();
  await i18n.changeLanguage(snapshot.locale);
  wireSettingsWindowI18n(i18n);
  await setSettingsWindowTitle();
  i18n.on("languageChanged", () => {
    void setSettingsWindowTitle().catch((error: unknown) => {
      console.error("Could not update Settings window title", error);
    });
  });

  root.render(
    <I18nProvider>
      <QueryClientProvider client={queryClient}>
        <SettingsApp />
        <Toaster />
      </QueryClientProvider>
    </I18nProvider>,
  );
}

void bootstrap().catch((error: unknown) => {
  console.error("Settings bootstrap failed", error);
  root.render(
    <I18nProvider>
      <SettingsUnavailable onClose={() => void getCurrentWebviewWindow().close()} />
    </I18nProvider>,
  );
});
