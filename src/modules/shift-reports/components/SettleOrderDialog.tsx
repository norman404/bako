import { Banknote, CreditCard, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { AmountList, AmountRow } from "@/components/ui/AmountList";
import { Dialog, DialogTitle } from "@/components/ui/dialog";
import { DialogActions } from "@/components/ui/DialogActions";
import { FieldError } from "@/components/ui/FieldError";
import { FormError } from "@/components/ui/FormError";
import { FormField } from "@/components/ui/FormField";
import { HeadlineAmount } from "@/components/ui/HeadlineAmount";
import { Input } from "@/components/ui/input";
import { SplitDialogAside, SplitDialogContent, SplitDialogMain } from "@/components/ui/SplitDialog";
import { formatPosCurrency, formatSignedPosCurrency } from "@/lib/currency";
import {
  buildPaymentInputs,
  calculatePaymentBreakdown,
  CHECKOUT_PAYMENT_MODE,
  formatPaymentAmountInput,
  isPaymentValid,
  PaymentFields,
  sanitizePaymentAmountInput,
  type CheckoutPaymentMode,
} from "@/modules/checkout";
import { getLinePricing, type CartItem } from "@/modules/order";
import type { ReopenedOrderSummary } from "../lib/reopened-order";
import { translateShiftError } from "../lib/translate-shift-error";
import { MIN_CHANGE_REASON_LENGTH } from "../order-changes";
import type { OrderDetail, OrderDetailPayment } from "../order-management";
import { NO_REFUND, planRefund, type Refund } from "../order-settlement";

const REASON_INPUT_ID = "refund-reason";
const REASON_ERROR_ID = "refund-reason-error";

export interface Settlement {
  collected: (Pick<OrderDetailPayment, "method" | "amount"> & { cashReceived?: number | null })[];
  refund: Refund;
  reason: string | null;
}

interface SettleOrderDialogProps {
  order: OrderDetail;
  summary: ReopenedOrderSummary;
  addedItems: CartItem[];
  isSaving: boolean;
  onClose: () => void;
  onSettle: (settlement: Settlement) => Promise<void>;
}

export function SettleOrderDialog({
  order,
  summary,
  addedItems,
  isSaving,
  onClose,
  onSettle,
}: SettleOrderDialogProps) {
  const { t } = useTranslation("shift");
  const [error, setError] = useState<string | null>(null);
  const isRefund = summary.difference < 0;
  const amount = Math.abs(summary.difference);

  async function handleSettle(settlement: Settlement) {
    setError(null);
    try {
      await onSettle(settlement);
    } catch (cause) {
      setError(translateShiftError(cause, t));
    }
  }

  const formProps = { amount, error, isSaving, onClose, onSettle: (value: Settlement) => void handleSettle(value) };

  return (
    <Dialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen && !isSaving) onClose();
      }}
    >
      <SplitDialogContent>
        <SplitDialogAside>
          <DialogTitle className="text-md">{t("reopen.title", { ticketNumber: order.ticketNumber })}</DialogTitle>
          <HeadlineAmount
            label={t(isRefund ? "reopen.toRefund" : "reopen.toCharge")}
            value={formatPosCurrency(amount)}
            className="mb-4 mt-5"
          />
          <AmountList className="scrollbar-thin min-h-0 content-start gap-2.5 overflow-y-auto overscroll-contain text-sm">
            {addedItems.map((item) => (
              <AmountRow
                key={item.lineId}
                label={`${item.quantity} ${item.product.name}`}
                value={formatSignedPosCurrency(getLinePricing(summary.pricing.additionsPricing, item.lineId).netTotal)}
              />
            ))}
            {summary.lines
              .filter((line) => line.removedQuantity > 0 || line.difference !== 0)
              .map((line) => (
                <AmountRow
                  key={line.item.id}
                  label={
                    line.removedQuantity > 0 ? (
                      <s>{`${line.removedQuantity} ${line.item.productName}`}</s>
                    ) : (
                      `${line.keptQuantity} ${line.item.productName}`
                    )
                  }
                  value={formatSignedPosCurrency(line.difference)}
                />
              ))}
          </AmountList>
        </SplitDialogAside>
        <SplitDialogMain>
          {isRefund ? <RefundForm payments={order.payments} {...formProps} /> : <ChargeForm {...formProps} />}
        </SplitDialogMain>
      </SplitDialogContent>
    </Dialog>
  );
}

interface SettlementFormProps {
  amount: number;
  error: string | null;
  isSaving: boolean;
  onClose: () => void;
  onSettle: (settlement: Settlement) => void;
}

function ChargeForm({ amount, error, isSaving, onClose, onSettle }: SettlementFormProps) {
  const { t } = useTranslation("shift");
  const [mode, setMode] = useState<CheckoutPaymentMode>(CHECKOUT_PAYMENT_MODE.CASH);
  const [cashInput, setCashInput] = useState(() => formatPaymentAmountInput(amount));
  const isValid = isPaymentValid(mode, cashInput, amount);

  function handleModeChange(nextMode: CheckoutPaymentMode) {
    const isMixed = nextMode === CHECKOUT_PAYMENT_MODE.MIXED;
    setMode(nextMode);
    setCashInput(formatPaymentAmountInput(isMixed ? Math.max(1, Math.floor(amount / 2)) : amount));
  }

  function handleConfirm() {
    const collected = buildPaymentInputs(mode, cashInput, amount);
    if (collected && !isSaving) onSettle({ collected, refund: NO_REFUND, reason: null });
  }

  return (
    <>
      <fieldset disabled={isSaving} className="min-w-0 transition-opacity duration-150 disabled:opacity-50">
        <PaymentFields
          total={amount}
          paymentMode={mode}
          cashAmountInput={cashInput}
          breakdown={calculatePaymentBreakdown(mode, cashInput, amount)}
          isPaymentValid={isValid}
          cardTitle={t("reopen.terminal")}
          onPaymentModeChange={handleModeChange}
          onCashInputChange={(value) => setCashInput(sanitizePaymentAmountInput(value))}
          autoFocusCash
          onCashSubmit={handleConfirm}
        />
      </fieldset>
      <FormError message={error} />
      <DialogActions
        cancelLabel={t("cancel")}
        confirmLabel={t("reopen.charge")}
        isBusy={isSaving}
        isConfirmDisabled={!isValid}
        onCancel={onClose}
        onConfirm={handleConfirm}
      />
    </>
  );
}

interface RefundFormProps extends SettlementFormProps {
  payments: OrderDetailPayment[];
}

function RefundForm({ amount, payments, error, isSaving, onClose, onSettle }: RefundFormProps) {
  const { t } = useTranslation("shift");
  const [reasonInput, setReasonInput] = useState("");
  const refund = planRefund(payments, amount);
  const reason = reasonInput.trim();
  const isReasonValid = reason.length >= MIN_CHANGE_REASON_LENGTH;
  const reasonError = reasonInput.length > 0 && !isReasonValid ? t("cashMovementReasonInvalid") : null;

  function handleConfirm() {
    if (isReasonValid && !isSaving) onSettle({ collected: [], refund, reason });
  }

  return (
    <>
      <div className="grid gap-2">
        {refund.cash > 0 ? <RefundMethod icon={Banknote} label={t("reopen.refundCash")} amount={refund.cash} /> : null}
        {refund.card > 0 ? <RefundMethod icon={CreditCard} label={t("reopen.refundCard")} amount={refund.card} /> : null}
      </div>
      <FormField label={t("cashMovementReason")} htmlFor={REASON_INPUT_ID}>
        <Input
          id={REASON_INPUT_ID}
          value={reasonInput}
          autoFocus
          autoComplete="off"
          disabled={isSaving}
          placeholder={t("reopen.reasonPlaceholder")}
          aria-invalid={reasonError !== null}
          aria-describedby={reasonError ? REASON_ERROR_ID : undefined}
          onChange={(event) => setReasonInput(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") handleConfirm();
          }}
        />
        <FieldError id={REASON_ERROR_ID} message={reasonError} />
      </FormField>
      <FormError message={error} />
      <DialogActions
        cancelLabel={t("cancel")}
        confirmLabel={t("reopen.refund")}
        isBusy={isSaving}
        isConfirmDisabled={!isReasonValid}
        onCancel={onClose}
        onConfirm={handleConfirm}
      />
    </>
  );
}

function RefundMethod({ icon: Icon, label, amount }: { icon: LucideIcon; label: string; amount: number }) {
  return (
    <p className="flex items-center gap-2.5 rounded-xl bg-fill px-4 py-5 text-md font-[550]">
      <Icon className="size-5 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1">{label}</span> <span>{formatPosCurrency(amount)}</span>
    </p>
  );
}
