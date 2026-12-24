import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { AmountList, AmountRow } from "@/components/ui/AmountList";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { DialogActions } from "@/components/ui/DialogActions";
import { HeadlineAmount } from "@/components/ui/HeadlineAmount";
import { SplitDialogAside, SplitDialogContent, SplitDialogMain } from "@/components/ui/SplitDialog";
import { Stepper } from "@/components/ui/Stepper";
import { formatPosCurrency } from "@/lib/currency";
import {
  buildPaymentInputs,
  calculatePaymentBreakdown,
  CHECKOUT_PAYMENT_MODE,
  formatPaymentAmountInput,
  getPaymentValidationMessage,
  PaymentFields,
  sanitizePaymentAmountInput,
  type CheckoutPaymentMode,
} from "@/modules/checkout";
import { priceEditedOrder } from "../lib/edit-order-pricing";
import type { OrderDetail, OrderDetailItem, UpdateOrderInput } from "../order-management";
import { useOrderDetail, useUpdateOrder } from "../use-order-management";
import { OrderDetailFallback } from "./OrderDetailFallback";

interface EditOrderModalProps {
  orderId: string;
  onClose: () => void;
}

function getPaymentMode(orderDetail: OrderDetail): CheckoutPaymentMode {
  const hasCash = orderDetail.payments.some((payment) => payment.method === "cash");
  const hasCard = orderDetail.payments.some((payment) => payment.method === "card");

  if (hasCash && hasCard) return CHECKOUT_PAYMENT_MODE.MIXED;
  if (hasCard) return CHECKOUT_PAYMENT_MODE.CARD;
  return CHECKOUT_PAYMENT_MODE.CASH;
}

function getCashInput(orderDetail: OrderDetail): string {
  const cashPayment = orderDetail.payments.find((payment) => payment.method === "cash");
  return formatPaymentAmountInput(cashPayment?.cashReceived ?? cashPayment?.amount ?? orderDetail.total);
}

export function EditOrderModal({ orderId, onClose }: EditOrderModalProps) {
  const { t } = useTranslation("shift");
  const { data: orderDetail, isError, refetch } = useOrderDetail(orderId);

  return (
    <Dialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      {orderDetail && !orderDetail.isVoided ? (
        <SplitDialogContent asideSize="large">
          <EditOrderForm key={orderDetail.id} orderDetail={orderDetail} onClose={onClose} />
        </SplitDialogContent>
      ) : (
        <DialogContent aria-describedby={undefined} className="grid max-w-[420px] gap-5 p-6">
          {orderDetail ? (
            <VoidedOrder orderDetail={orderDetail} onClose={onClose} />
          ) : (
            <OrderDetailFallback
              title={t("editOrder")}
              isError={isError}
              onRetry={() => void refetch()}
              onClose={onClose}
            />
          )}
        </DialogContent>
      )}
    </Dialog>
  );
}

interface OrderDetailViewProps {
  orderDetail: OrderDetail;
  onClose: () => void;
}

function VoidedOrder({ orderDetail, onClose }: OrderDetailViewProps) {
  const { t } = useTranslation(["shift", "common"]);

  return (
    <>
      <header className="flex items-center justify-between gap-3">
        <DialogTitle>{t("editOrderTitle", { ticketNumber: orderDetail.ticketNumber })}</DialogTitle>
        <Badge variant="destructive">{t("orderVoidedBadge")}</Badge>
      </header>
      <AmountList className="gap-2.5">
        {orderDetail.items.map((item) => (
          <AmountRow
            key={item.id}
            label={`${item.quantity} ${item.productName}`}
            value={formatPosCurrency(item.unitPrice * item.quantity - item.discountAmount)}
          />
        ))}
        <AmountRow variant="strong" label={t("orderTotal")} value={formatPosCurrency(orderDetail.total)} />
      </AmountList>
      <Button variant="secondary" size="medium" className="justify-self-end" onClick={onClose}>
        {t("common:close")}
      </Button>
    </>
  );
}

function EditOrderForm({ orderDetail, onClose }: OrderDetailViewProps) {
  const { t } = useTranslation("shift");
  const [items, setItems] = useState<OrderDetailItem[]>(orderDetail.items);
  const [paymentMode, setPaymentMode] = useState<CheckoutPaymentMode>(() => getPaymentMode(orderDetail));
  const [cashAmountInput, setCashAmountInput] = useState(() => getCashInput(orderDetail));
  const updateOrder = useUpdateOrder();

  const pricing = priceEditedOrder(orderDetail, items);
  const { total } = pricing;
  const isPaymentValid = getPaymentValidationMessage(paymentMode, cashAmountInput, total) === null;

  function handleQuantityChange(itemId: string, quantity: number) {
    setItems((current) => current.map((item) => (item.id === itemId ? { ...item, quantity } : item)));
  }

  function handlePaymentModeChange(nextMode: CheckoutPaymentMode) {
    setPaymentMode(nextMode);
    if (nextMode === CHECKOUT_PAYMENT_MODE.MIXED) {
      const currentCash = Number.parseFloat(cashAmountInput.replace(",", "."));
      if (!Number.isFinite(currentCash) || currentCash * 100 >= total) {
        setCashAmountInput(formatPaymentAmountInput(Math.max(1, Math.floor(total / 2))));
      }
    } else if (nextMode === CHECKOUT_PAYMENT_MODE.CASH && cashAmountInput.length === 0) {
      setCashAmountInput(formatPaymentAmountInput(total));
    }
  }

  async function handleSave() {
    const payments = buildPaymentInputs(paymentMode, cashAmountInput, total);
    if (!payments) return;

    const input: UpdateOrderInput = {
      items: pricing.items,
      promotions: pricing.promotions,
      payments: payments.map((payment) => ({
        method: payment.method,
        amount: payment.amount,
        cashReceived: payment.cashReceived ?? null,
      })),
    };

    try {
      await updateOrder.mutateAsync({ orderId: orderDetail.id, input });
      toast.success(t("orderUpdated", { ticketNumber: orderDetail.ticketNumber }));
      onClose();
    } catch {
      toast.error(t("updateFailed"));
    }
  }

  return (
    <>
      <SplitDialogAside>
        <DialogTitle className="text-md">
          {t("editOrderTitle", { ticketNumber: orderDetail.ticketNumber })}
        </DialogTitle>
        <HeadlineAmount label={t("orderTotal")} value={formatPosCurrency(total)} className="mb-3 mt-5" />
        <ul className="scrollbar-thin min-h-0 overflow-y-auto overscroll-contain">
          {items.map((item) => (
            <EditableLine
              key={item.id}
              item={item}
              discount={pricing.discountByItemId.get(item.id) ?? 0}
              onQuantityChange={(quantity) => handleQuantityChange(item.id, quantity)}
              onRemove={
                items.length > 1
                  ? () => setItems((current) => current.filter((line) => line.id !== item.id))
                  : undefined
              }
            />
          ))}
        </ul>
      </SplitDialogAside>
      <SplitDialogMain>
        <PaymentFields
          total={total}
          paymentMode={paymentMode}
          cashAmountInput={cashAmountInput}
          breakdown={calculatePaymentBreakdown(paymentMode, cashAmountInput, total)}
          isPaymentValid={isPaymentValid}
          cardTitle={t("cardTotal")}
          onPaymentModeChange={handlePaymentModeChange}
          onCashInputChange={(value) => setCashAmountInput(sanitizePaymentAmountInput(value))}
        />
        <DialogActions
          cancelLabel={t("cancel")}
          confirmLabel={t("saveChanges")}
          isBusy={updateOrder.isPending}
          isConfirmDisabled={!isPaymentValid}
          onCancel={onClose}
          onConfirm={() => void handleSave()}
        />
      </SplitDialogMain>
    </>
  );
}

interface EditableLineProps {
  item: OrderDetailItem;
  discount: number;
  onQuantityChange: (quantity: number) => void;
  onRemove?: () => void;
}

function EditableLine({ item, discount, onQuantityChange, onRemove }: EditableLineProps) {
  const { t } = useTranslation(["shift", "order"]);
  const { productName, quantity } = item;

  return (
    <li className="grid gap-2 py-2.5">
      <p className="flex justify-between gap-3 font-[550]">
        <span className="min-w-0 [overflow-wrap:anywhere]">{productName}</span>{" "}
        <span className="shrink-0">{formatPosCurrency(item.unitPrice * quantity - discount)}</span>
      </p>
      <div className="flex items-center gap-3">
        <Stepper
          className="bg-tile"
          value={quantity}
          min={1}
          decreaseLabel={t("order:cart.decreaseAriaLabel", { productName })}
          increaseLabel={t("order:cart.increaseAriaLabel", { productName })}
          onDecrease={() => onQuantityChange(quantity - 1)}
          onIncrease={() => onQuantityChange(quantity + 1)}
        />
        {discount > 0 ? (
          <span className="text-xs font-medium text-success">
            {t("promotions.discountLine")} −{formatPosCurrency(discount)}
          </span>
        ) : null}
        {onRemove ? (
          <Button
            variant="ghost"
            size="icon"
            className="ml-auto hover:text-danger"
            onClick={onRemove}
            aria-label={t("order:cart.removeAriaLabel", { productName })}
          >
            <Trash2 className="size-[18px]" aria-hidden="true" />
          </Button>
        ) : null}
      </div>
    </li>
  );
}
