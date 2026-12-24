import { useRef, useState } from "react";
import { AlertTriangle, Banknote, LoaderCircle, Printer, Smartphone, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { DialogActions } from "@/components/ui/DialogActions";
import { FormError } from "@/components/ui/FormError";
import { MoneyField } from "@/components/ui/MoneyField";
import { Notice } from "@/components/ui/Notice";
import { ResultBox } from "@/components/ui/ResultBox";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SplitDialogMain } from "@/components/ui/SplitDialog";
import { formatPosCurrency } from "@/lib/currency";
import { useFeatureFlagsStore } from "@/modules/feature-flags";
import {
  DELIVERY_PAYMENT_METHOD,
  parseDeliveryAmount,
  type DeliveryPaymentMethod,
  type PendingDelivery,
} from "../delivery";
import { translateShiftError } from "../lib/translate-shift-error";
import type { useConfirmDelivery } from "../use-deliveries";
import type { useReprintLabels } from "../use-reprint-labels";
import { useActiveShift } from "../use-shift-reports";
import { VoidOrderConfirm } from "./VoidOrderConfirm";

interface ConfirmDeliveryFormProps {
  order: PendingDelivery;
  confirmDelivery: ReturnType<typeof useConfirmDelivery>;
  labels: ReturnType<typeof useReprintLabels>;
  onClose: () => void;
}

function ConfirmDeliveryForm({ order, confirmDelivery, labels, onClose }: ConfirmDeliveryFormProps) {
  const { t } = useTranslation(["order", "shift", "common"]);
  const [amountInput, setAmountInput] = useState("");
  const [method, setMethod] = useState<DeliveryPaymentMethod | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);
  const shiftEnabled = useFeatureFlagsStore((state) => state.flags.shift_management_enabled ?? false);
  const { data: activeShift, isPending: isLoadingShift } = useActiveShift();

  const isPlatform = method === DELIVERY_PAYMENT_METHOD.PLATFORM;
  const parsedAmount = parseDeliveryAmount(amountInput);
  const amount = isPlatform ? order.catalogTotal : parsedAmount;
  const isMissingShift = shiftEnabled && !activeShift;
  const isBusy = confirmDelivery.isPending;

  async function handleConfirm() {
    if (inFlight.current || amount === null || method === null || isMissingShift) return;
    inFlight.current = true;
    setError(null);
    try {
      await confirmDelivery.mutateAsync({
        orderId: order.id,
        input: { amount, method, shiftId: shiftEnabled ? (activeShift?.id ?? null) : null },
      });
      toast.success(t("delivery.confirmedToast", { ticketNumber: order.ticketNumber }));
    } catch (cause) {
      setError(translateShiftError(cause, t));
    } finally {
      inFlight.current = false;
    }
  }

  function getConfirmLabel() {
    if (isBusy) return t("delivery.confirming");
    if (isPlatform || amount === null) return t("delivery.confirm");
    return t("delivery.confirmAmount", { amount: formatPosCurrency(amount) });
  }

  return (
    <SplitDialogMain>
      <fieldset disabled={isBusy} className="grid min-w-0 gap-4 transition-opacity duration-150 disabled:opacity-50 wide:gap-5">
        <DeliveryHeader order={order} labels={labels} />
        <SegmentedControl
          size="large"
          ariaLabel={t("delivery.collection")}
          options={[
            { value: DELIVERY_PAYMENT_METHOD.CASH, label: t("delivery.cash"), icon: Banknote },
            { value: DELIVERY_PAYMENT_METHOD.PLATFORM, label: t("delivery.platform"), icon: Smartphone },
          ]}
          activeValue={method ?? ""}
          onSelect={(value) => {
            setMethod(value as DeliveryPaymentMethod);
            setError(null);
          }}
        />
        {isPlatform ? (
          <ResultBox
            label={t("delivery.catalogReference")}
            detail={t("delivery.platformHint")}
            value={formatPosCurrency(order.catalogTotal)}
            className="min-h-[90px]"
          />
        ) : (
          <MoneyField
            id={`delivery-amount-${order.id}`}
            label={t("delivery.finalAmount")}
            value={amountInput}
            autoFocus
            onChange={(value) => {
              setAmountInput(value);
              setError(null);
            }}
            error={amountInput.length > 0 && parsedAmount === null ? t("delivery.invalidAmount") : null}
          />
        )}
      </fieldset>
      {isMissingShift && !isLoadingShift ? (
        <Notice icon={AlertTriangle} tone="warning">
          {t("delivery.shiftRequired")}
        </Notice>
      ) : null}
      <FormError message={error} />
      <DialogActions
        cancelLabel={t("common:close")}
        confirmLabel={getConfirmLabel()}
        isBusy={isBusy}
        isConfirmDisabled={amount === null || method === null || isMissingShift}
        onCancel={onClose}
        onConfirm={() => void handleConfirm()}
      />
    </SplitDialogMain>
  );
}

type DeliveryHeaderProps = Pick<ConfirmDeliveryFormProps, "order" | "labels">;

function DeliveryHeader({ order, labels }: DeliveryHeaderProps) {
  const { t } = useTranslation("order");
  const [isVoiding, setIsVoiding] = useState(false);
  const facts = [
    order.deliveryReference ? t("delivery.reference", { reference: order.deliveryReference }) : null,
    order.orderName,
    t("cart.itemsCount", { count: order.itemCount }),
  ].filter(Boolean);

  return (
    <header className="grid gap-1">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <h3 className="text-md font-semibold">
          {t(`channels.${order.channel}`)} #{order.ticketNumber}
        </h3>
        <div className="-my-2 -mr-3 flex">
          <Button
            variant="ghost"
            size="medium"
            className="px-3"
            disabled={labels.isPrinting}
            onClick={() => void labels.reprint(order)}
          >
            {labels.isPrinting ? (
              <LoaderCircle className="size-[18px] animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <Printer className="size-[18px]" aria-hidden="true" />
            )}
            {t("delivery.labels")}
          </Button>
          <Button variant="danger-ghost" size="medium" className="px-3" onClick={() => setIsVoiding(true)}>
            <Trash2 className="size-[18px]" aria-hidden="true" />
            {t("delivery.void")}
          </Button>
        </div>
      </div>
      <p className="text-xs text-text-secondary [overflow-wrap:anywhere]">{facts.join(", ")}</p>
      {isVoiding ? (
        <VoidOrderConfirm
          orderId={order.id}
          ticketNumber={order.ticketNumber}
          open
          onClose={() => setIsVoiding(false)}
        />
      ) : null}
    </header>
  );
}

export { ConfirmDeliveryForm };
