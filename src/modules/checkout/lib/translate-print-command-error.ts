import type { TFunction } from "i18next";

import { CommandPrinterNotConfiguredError } from "../errors";

export function translatePrintCommandError(error: Error, t: TFunction): string {
  if (error instanceof CommandPrinterNotConfiguredError) return t("shift:noCommandPrinterConfigured");
  return error.message;
}
