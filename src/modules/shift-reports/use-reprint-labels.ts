import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { getKitchenCommandLabels } from "@/modules/checkout";
import { useCategories } from "@/modules/menu";
import { usePrinters } from "@/modules/printer";
import { useSettingsStore } from "@/modules/settings";
import type { PendingDelivery } from "./delivery";
import { reprintCommand } from "./lib/reprint-command";
import { useFetchOrderDetail } from "./use-order-management";

const DEFAULT_HEADER = "COMANDA";

export function useReprintLabels() {
  const { t } = useTranslation("shift");
  const [isPrinting, setIsPrinting] = useState(false);
  const { data: printers = [] } = usePrinters();
  const { data: categories = [] } = useCategories();
  const header = useSettingsStore((state) => state.comandaHeaderText);
  const fetchOrderDetail = useFetchOrderDetail();

  async function reprint(order: PendingDelivery) {
    if (isPrinting) return;
    setIsPrinting(true);
    try {
      const detail = await fetchOrderDetail(order.id);
      if (detail.isVoided) throw new Error("Voided order");
      const result = await reprintCommand(
        detail,
        printers,
        categories,
        header?.trim() || DEFAULT_HEADER,
        getKitchenCommandLabels(t),
      );
      if (result.errors.length > 0) toast.error(t("reprintFailed"));
      else if (result.printedCount === 0) toast.error(t("noCommandPrinterConfigured"));
      else toast.success(t("commandReprinted", { ticketNumber: order.ticketNumber }));
    } catch {
      toast.error(t("reprintFailed"));
    } finally {
      setIsPrinting(false);
    }
  }

  return { isPrinting, reprint };
}
