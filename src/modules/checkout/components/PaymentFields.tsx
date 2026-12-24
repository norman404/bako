import { Banknote, CreditCard, Split } from "lucide-react";
import { useTranslation } from "react-i18next";

import { MoneyField } from "@/components/ui/MoneyField";
import { ResultBox } from "@/components/ui/ResultBox";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { formatPosCurrency } from "@/lib/currency";
import {
  CHECKOUT_PAYMENT_MODE,
  calculateMissingCash,
  type CheckoutPaymentMode,
  type PaymentBreakdown,
} from "../lib/payment";

interface PaymentFieldsProps {
  total: number;
  paymentMode: CheckoutPaymentMode;
  cashAmountInput: string;
  breakdown: PaymentBreakdown;
  isPaymentValid: boolean;
  cardTitle: string;
  onPaymentModeChange: (mode: CheckoutPaymentMode) => void;
  onCashInputChange: (value: string) => void;
  autoFocusCash?: boolean;
  onCashSubmit?: () => void;
}

function formatAmount(amount: number | null): string | null {
  return amount === null ? null : formatPosCurrency(amount);
}

function PaymentFields({
  total,
  paymentMode,
  cashAmountInput,
  breakdown,
  isPaymentValid,
  cardTitle,
  onPaymentModeChange,
  onCashInputChange,
  autoFocusCash = false,
  onCashSubmit,
}: PaymentFieldsProps) {
  const { t } = useTranslation("checkout");
  const isMixed = paymentMode === CHECKOUT_PAYMENT_MODE.MIXED;
  const mixedError =
    !isMixed || isPaymentValid
      ? null
      : breakdown.cashApplied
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
        <div className="flex h-[186px] flex-col items-start justify-between rounded-xl bg-fill p-5 wide:h-[190px]">
          <p className="flex items-center gap-2 text-md font-[550]">
            <CreditCard className="size-5" aria-hidden="true" />
            {cardTitle}
          </p>
          <p className="text-[52px] font-[640] leading-none tracking-[-0.04em]">{formatPosCurrency(total)}</p>
        </div>
      ) : (
        <>
          <MoneyField
            id="cash-amount"
            label={t(isMixed ? "payment.appliedLabel" : "payment.receivedLabel")}
            value={cashAmountInput}
            autoFocus={autoFocusCash}
            selectOnFocus={autoFocusCash}
            onChange={onCashInputChange}
            onSubmit={onCashSubmit}
            error={mixedError}
          />
          {isMixed ? (
            <ResultBox
              label={t("payment.cardRemaining")}
              value={isPaymentValid ? formatAmount(breakdown.cardAmount) : null}
            />
          ) : isPaymentValid ? (
            <ResultBox label={t("payment.change")} value={formatAmount(breakdown.changeAmount)} tone="success" />
          ) : (
            <ResultBox
              label={t("payment.missing")}
              value={formatPosCurrency(calculateMissingCash(cashAmountInput, total))}
              tone="danger"
            />
          )}
        </>
      )}
    </div>
  );
}

export { PaymentFields };
