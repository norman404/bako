import { useTranslation } from "react-i18next";

import { usePrinters } from "@/modules/printer";
import type { CartItem } from "@/modules/order";
import type { Category } from "@/modules/menu";
import { CommandPrinterNotConfiguredError } from "./errors";
import { buildKitchenCommands } from "./lib/build-kitchen-commands";
import { getKitchenCommandLabels } from "./lib/print-labels";
import { printCommand } from "./print-command.adapter";
import { useSettingsStore } from "@/modules/settings";

export interface UsePrintCommandsOptions {
  enabled?: boolean;
  categories: Category[];
}

export function usePrintCommands(options: UsePrintCommandsOptions) {
  const { enabled = true, categories } = options;
  const { t } = useTranslation("checkout");
  const { data: printers = [] } = usePrinters({ enabled });
  const comandaHeaderText = useSettingsStore((state) => state.comandaHeaderText);
  const headerText = comandaHeaderText?.trim() || "COMANDA";

  return {
    printCommands: async (cartItems: CartItem[], orderName: string | null = null) => {
      const commands = buildKitchenCommands(
        cartItems.map((item) => ({
          product: {
            id: item.product.id,
            name: item.product.name,
            categoryId: item.product.categoryId,
          },
          quantity: item.quantity,
          selectedModifiers: item.selectedModifiers,
        })),
        printers,
        categories,
        headerText,
        orderName,
      );

      if (commands.length === 0 && cartItems.length > 0) {
        return [new CommandPrinterNotConfiguredError()];
      }
      const labels = getKitchenCommandLabels(t);
      const results = await Promise.all(commands.map((command) => printCommand(command, labels)));
      const errors = results.filter((result) => result.isErr()).map((result) => result.error);

      return errors;
    },
  };
}
