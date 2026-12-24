import { invoke } from "@tauri-apps/api/core";

interface TestPrinterInput {
  printerType: string;
  printerAddress: string;
  labelWidthMm?: number;
  labelHeightMm?: number;
  labelGapMm?: number;
  labelLanguage?: string;
}

export interface TestPageLabels {
  title: string;
  message: string;
}

export async function testPrinter(input: TestPrinterInput, labels: TestPageLabels): Promise<void> {
  if (input.printerType.trim() === "" || input.printerAddress.trim() === "") {
    throw new Error("Faltan datos de la impresora");
  }

  await invoke("test_printer", {
    input: {
      printerType: input.printerType,
      printerAddress: input.printerAddress,
      labels,
      labelWidthMm: input.labelWidthMm,
      labelHeightMm: input.labelHeightMm,
      labelGapMm: input.labelGapMm,
      labelLanguage: input.labelLanguage,
    },
  });
}
