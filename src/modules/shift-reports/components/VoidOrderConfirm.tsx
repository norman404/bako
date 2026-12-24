import { Ban } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useVoidOrder } from "../use-order-management";
import { translateShiftError } from "../lib/translate-shift-error";

interface VoidOrderConfirmProps {
  orderId: string;
  ticketNumber: number;
  open: boolean;
  onClose: () => void;
}

export function VoidOrderConfirm({ orderId, ticketNumber, open, onClose }: VoidOrderConfirmProps) {
  const { t } = useTranslation("shift");
  const voidOrder = useVoidOrder();

  async function handleVoid() {
    try {
      await voidOrder.mutateAsync(orderId);
      toast.success(t("orderVoided", { ticketNumber }));
      onClose();
    } catch (error) {
      toast.error(translateShiftError(error, t));
    }
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      title={t("confirmVoidOrder", { ticketNumber })}
      description={t("confirmVoidOrderDescription")}
      cancelLabel={t("goBack")}
      confirmLabel={t("voidOrder")}
      confirmVariant="danger"
      confirmIcon={Ban}
      isLoading={voidOrder.isPending}
      onConfirm={() => void handleVoid()}
    />
  );
}
