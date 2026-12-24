import { Banknote, CircleAlert, CreditCard, Split } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { formatPosCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { CHECKOUT_PAYMENT_MODE, calculateMissingCash, type CheckoutPaymentMode } from "../lib/payment";

interface CheckoutModalPaymentProps {
  total: number;
  paymentMode: CheckoutPaymentMode;
  cashAmountInput: string;
  cashAppliedAmount: number | null;
  cardAmount: number | null;
  changeAmount: number | null;
  isPaymentValid: boolean;
  onPaymentModeChange: (mode: CheckoutPaymentMode) => void;
  onCashInputChange: (value: string) => void;
}

const CASH_INPUT_ID = "cash-amount";
const CASH_ERROR_ID = "cash-amount-error";

function CheckoutModalPayment({
  total,
  paymentMode,
  cashAmountInput,
  cashAppliedAmount,
  cardAmount,
  changeAmount,
  isPaymentValid,
  onPaymentModeChange,
  onCashInputChange,
}: CheckoutModalPaymentProps) {
  const { t } = useTranslation("checkout");
  const isMixed = paymentMode === CHECKOUT_PAYMENT_MODE.MIXED;
  const mixedError =
    !isMixed || isPaymentValid
      ? null
      : cashAppliedAmount
        ? t("payment.mixedTooHigh", { total: formatPosCurrency(total) })
        : t("payment.mixedRequired");

  return (
    <div className="grid gap-4 wide:gap-5">
      <SegmentedControl
        size="large"
        ariaLabel={t("payment.methodLabel")}
        options={[
          { value: CHECKOUT_PAYMENT_MODE.CASH, label: t("payment.cash"), icon: Banknote },
          { value: CHECKOUT_PAYMENT_MODE.CARD, label: t("payment.card"), icon: CreditCard },
          { value: CHECKOUT_PAYMENT_MODE.MIXED, label: t("payment.mixed"), icon: Split },
        ]}
        activeValue={paymentMode}
        onSelect={(value) => onPaymentModeChange(value as CheckoutPaymentMode)}
      />

      {paymentMode === CHECKOUT_PAYMENT_MODE.CARD ? (
        <div className="flex h-[185px] flex-col items-start justify-between rounded-xl bg-fill p-5 wide:h-[189px]">
          <p className="flex items-center gap-2 text-md font-[550]">
            <CreditCard className="size-5" aria-hidden="true" />
            {t("payment.terminal")}
          </p>
          <p className="text-[52px] font-[640] leading-none tracking-[-0.04em]">{formatPosCurrency(total)}</p>
        </div>
      ) : (
        <>
          <div className="grid gap-1.5">
            <Label htmlFor={CASH_INPUT_ID} className="leading-5">
              {t(isMixed ? "payment.appliedLabel" : "payment.receivedLabel")}
            </Label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-[28px] text-text-dim"
              >
                $
              </span>
              <Input
                id={CASH_INPUT_ID}
                value={cashAmountInput}
                onInput={(event) => onCashInputChange(event.currentTarget.value)}
                className="h-16 rounded-xl pl-11 text-[28px] font-semibold tracking-[-0.02em] aria-invalid:border-danger"
                placeholder="0.00"
                inputMode="decimal"
                autoComplete="off"
                aria-invalid={mixedError !== null}
                aria-describedby={mixedError ? CASH_ERROR_ID : undefined}
              />
            </div>
            {mixedError ? (
              <p id={CASH_ERROR_ID} role="alert" className="flex items-center gap-1.5 text-sm text-danger">
                <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
                {mixedError}
              </p>
            ) : null}
          </div>
          {isMixed ? (
            <PaymentResult label={t("payment.cardRemaining")} amount={isPaymentValid ? cardAmount : null} />
          ) : isPaymentValid ? (
            <PaymentResult label={t("payment.change")} amount={changeAmount} tone="success" />
          ) : (
            <PaymentResult
              label={t("payment.missing")}
              amount={calculateMissingCash(cashAmountInput, total)}
              tone="danger"
            />
          )}
        </>
      )}
    </div>
  );
}

interface PaymentResultProps {
  label: string;
  amount: number | null;
  tone?: "neutral" | "success" | "danger";
}

function PaymentResult({ label, amount, tone = "neutral" }: PaymentResultProps) {
  return (
    <div
      role="status"
      className={cn(
        "flex h-20 items-center justify-between gap-3 rounded-xl px-4 text-md font-[550]",
        tone === "neutral" && "bg-fill",
        tone === "success" && "bg-success/15",
        tone === "danger" && "bg-danger/10 text-danger",
      )}
    >
      <span className="flex items-center gap-2">
        {tone === "danger" ? <CircleAlert className="size-5" aria-hidden="true" /> : null}
        {label}
      </span>
      <span
        className={cn("text-display font-[640] leading-none tracking-[-0.03em]", tone === "success" && "text-success")}
      >
        {amount === null ? "—" : formatPosCurrency(amount)}
      </span>
    </div>
  );
}

export { CheckoutModalPayment };
