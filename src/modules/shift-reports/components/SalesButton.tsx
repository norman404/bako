import { ReceiptText } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { NavItem } from "@/components/ui/NavItem";
import { useReopenedOrderStore } from "../reopened-order-store";
import { ReopenSaleDialog } from "./ReopenSaleDialog";

export function SalesButton() {
  const { t } = useTranslation("shift");
  const [isOpen, setIsOpen] = useState(false);
  const hasReopenedOrder = useReopenedOrderStore((state) => state.order !== null);

  return (
    <>
      <NavItem
        icon={ReceiptText}
        label={t("reopen.button")}
        disabled={hasReopenedOrder}
        onClick={() => setIsOpen(true)}
      />
      <ReopenSaleDialog isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
