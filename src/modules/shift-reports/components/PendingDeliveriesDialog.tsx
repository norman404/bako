import { useState } from "react";
import { Bike, CircleAlert, LoaderCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Notice } from "@/components/ui/Notice";
import { SplitDialogAside, SplitDialogContent } from "@/components/ui/SplitDialog";
import { cn } from "@/lib/utils";
import type { PendingDelivery } from "../delivery";
import { formatOrderMoment } from "../lib/shift-dates";
import { useConfirmDelivery, usePendingDeliveries } from "../use-deliveries";
import { useReprintLabels } from "../use-reprint-labels";
import { ConfirmDeliveryForm } from "./ConfirmDeliveryForm";

interface PendingDeliveriesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function PendingDeliveriesDialog({ open, onOpenChange }: PendingDeliveriesDialogProps) {
  const { data: pending = [] } = usePendingDeliveries();
  const handleClose = () => onOpenChange(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {pending.length > 0 ? (
        <SplitDialogContent>
          <PendingDeliveries pending={pending} onClose={handleClose} />
        </SplitDialogContent>
      ) : (
        <DialogContent aria-describedby={undefined} className="grid max-w-[420px] gap-5 p-6">
          <NoPendingDeliveries onClose={handleClose} />
        </DialogContent>
      )}
    </Dialog>
  );
}

function NoPendingDeliveries({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation(["order", "shift", "common"]);
  const { isError, isLoading, refetch } = usePendingDeliveries();

  return (
    <>
      <DialogTitle>{t("delivery.pendingTitle")}</DialogTitle>
      {isLoading ? (
        <p role="status" className="flex items-center justify-center gap-2.5 py-8 text-text-dim">
          <LoaderCircle className="size-[18px] animate-spin motion-reduce:animate-none" aria-hidden="true" />
          {t("delivery.loading")}
        </p>
      ) : isError ? (
        <Notice icon={CircleAlert} tone="danger">
          {t("delivery.loadFailed")}
        </Notice>
      ) : (
        <EmptyState className="grid justify-items-center gap-3">
          <Bike className="size-8" aria-hidden="true" />
          {t("delivery.empty")}
        </EmptyState>
      )}
      <footer className="flex justify-end gap-2.5">
        <Button variant="secondary" size="medium" onClick={onClose}>
          {t("common:close")}
        </Button>
        {isError ? (
          <Button variant="cta" size="medium" onClick={() => void refetch()}>
            {t("shift:retry")}
          </Button>
        ) : null}
      </footer>
    </>
  );
}

interface PendingDeliveriesProps {
  pending: PendingDelivery[];
  onClose: () => void;
}

function PendingDeliveries({ pending, onClose }: PendingDeliveriesProps) {
  const { t, i18n } = useTranslation("order");
  const confirmDelivery = useConfirmDelivery();
  const labels = useReprintLabels();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedOrder = pending.find((order) => order.id === selectedId) ?? pending[0];
  const now = new Date();

  return (
    <>
      <SplitDialogAside>
        <DialogTitle className="text-md">{t("delivery.pendingTitle")}</DialogTitle>
        <ul className="scrollbar-thin -mx-3 mt-4 grid min-h-0 content-start gap-0.5 overflow-y-auto overscroll-contain">
          {pending.map((order) => (
            <li key={order.id}>
              <button
                type="button"
                aria-current={order.id === selectedOrder.id ? "true" : undefined}
                disabled={confirmDelivery.isPending}
                onClick={() => setSelectedId(order.id)}
                className={cn(
                  "grid min-h-15 w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] content-center gap-x-2 gap-y-0.5 rounded-control px-3 py-2 text-left transition-colors duration-150",
                  order.id === selectedOrder.id ? "bg-fill" : "hover:bg-hover",
                )}
              >
                <span className="font-[550] leading-5">
                  {t(`channels.${order.channel}`)} #{order.ticketNumber}
                </span>{" "}
                <time dateTime={order.createdAt.toISOString()} className="text-xs leading-5 text-text-secondary">
                  {formatOrderMoment(order.createdAt, now, i18n.language)}
                </time>{" "}
                <span className="col-span-2 text-xs text-text-secondary [overflow-wrap:anywhere]">
                  {order.deliveryReference
                    ? t("delivery.reference", { reference: order.deliveryReference })
                    : t("cart.itemsCount", { count: order.itemCount })}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </SplitDialogAside>
      <ConfirmDeliveryForm
        key={selectedOrder.id}
        order={selectedOrder}
        confirmDelivery={confirmDelivery}
        labels={labels}
        onClose={onClose}
      />
    </>
  );
}

export { PendingDeliveriesDialog };
