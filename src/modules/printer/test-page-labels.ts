import type { TFunction } from "i18next";

import type { TestPageLabels } from "./test-printer.adapter";

export function getTestPageLabels(t: TFunction): TestPageLabels {
  return {
    title: t("settings:printer.testPage.title"),
    message: t("settings:printer.testPage.message"),
  };
}
