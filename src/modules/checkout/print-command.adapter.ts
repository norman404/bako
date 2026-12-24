import { ResultAsync } from "neverthrow";
import { invoke } from "@tauri-apps/api/core";

import type { PrintCommandLabels, PrintCommandOptions } from "./print-command";

export interface PrintCommandPayload {
  printerType: string;
  printerAddress: string;
  labels: PrintCommandLabels;
  orderName: string | null;
  headerText: string;
  items: Array<{
    name: string;
    quantity: number;
    modifiers: Array<{
      groupName: string;
      optionName: string | null;
      textValue: string | null;
    }>;
  }>;
  labelWidthMm?: number;
  labelHeightMm?: number;
  labelGapMm?: number;
  labelLanguage?: string;
}

export function buildPrintCommandPayload(
  input: PrintCommandOptions,
  labels: PrintCommandLabels,
): PrintCommandPayload {
  return {
    printerType: input.destination.printerType,
    printerAddress: input.destination.printerAddress,
    labels,
    orderName: input.orderName,
    headerText: input.headerText,
    items: input.items.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      modifiers: item.modifiers,
    })),
    labelWidthMm: input.destination.labelWidthMm,
    labelHeightMm: input.destination.labelHeightMm,
    labelGapMm: input.destination.labelGapMm,
    labelLanguage: input.destination.labelLanguage,
  };
}

export function printCommand(
  input: PrintCommandOptions,
  labels: PrintCommandLabels,
): ResultAsync<void, Error> {
  const payload = buildPrintCommandPayload(input, labels);

  const invokeAsync = async (): Promise<void> => {
    await invoke("print_command", { input: payload });
  };

  return ResultAsync.fromPromise(invokeAsync(), (error) => {
    if (error instanceof Error) return error;
    return new Error(String(error));
  });
}
