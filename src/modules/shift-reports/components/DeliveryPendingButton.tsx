import { useState } from "react";
import { AlertCircle, Bike } from "lucide-react";
import { useTranslation } from "react-i18next";

import { NavItem } from "@/components/ui/NavItem";
import { usePendingDeliveries } from "../use-deliveries";
import { PendingDeliveriesDialog } from "./PendingDeliveriesDialog";

export function DeliveryPendingButton() {
  const { t } = useTranslation("order");
  const [open, setOpen] = useState(false);
  const { data: pending = [], isError } = usePendingDeliveries();

  return (
    <>
      <NavItem
        icon={Bike}
        label={t("delivery.toolbar")}
        aria-label={isError ? t("delivery.loadFailed") : t("delivery.pendingButton", { count: pending.length })}
        trailing={
          isError ? (
            <AlertCircle className="size-4 text-warning" aria-hidden="true" />
          ) : pending.length > 0 ? (
            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-[7px] bg-text-muted px-1.5 text-xs font-[550] text-surface-sunken max-wide:h-[18px] max-wide:min-w-[18px] max-wide:rounded-sm max-wide:px-1 max-wide:text-2xs">
              {pending.length}
            </span>
          ) : null
        }
        onClick={() => setOpen(true)}
      />
      <PendingDeliveriesDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
