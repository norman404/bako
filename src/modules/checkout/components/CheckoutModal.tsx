import { useTranslation } from "react-i18next";

import { Dialog } from "@/components/ui/dialog";
import { DialogActions } from "@/components/ui/DialogActions";
import { FormError } from "@/components/ui/FormError";
import { SplitDialogContent, SplitDialogMain } from "@/components/ui/SplitDialog";
import type { CartItem, CartPricing } from "@/modules/order";
import { CheckoutModalOrderSummary } from "./CheckoutModal.OrderSummary";
import { PaymentFields } from "./PaymentFields";
import type { CreateOrderInput } from "../use-checkout";
import { useCheckoutForm } from "../use-checkout-form";

interface CheckoutModalProps {
  items: CartItem[];
  pricing: CartPricing;
  orderName: string;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirmCheckout: (input: CreateOrderInput) => Promise<void>;
}

function CheckoutModal({
  items,
  pricing,
  orderName,
  isSubmitting = false,
  onClose,
  onConfirmCheckout,
}: CheckoutModalProps) {
  const { t } = useTranslation("checkout");
  const {
    paymentMode,
    cashAmountInput,
    formError,
    breakdown,
    hasValidPayment,
    isDisabled,
    handleCloseRequest,
    handlePaymentModeChange,
    handleCashInputChange,
    handleConfirm,
  } = useCheckoutForm({
    items,
    orderName,
    pricing,
    isSubmitting,
    onClose,
    onConfirmCheckout,
  });

  return (
    <Dialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen && !isSubmitting) handleCloseRequest();
      }}
    >
      <SplitDialogContent
        onInteractOutside={(event) => {
          if (isSubmitting) event.preventDefault();
        }}
      >
        <CheckoutModalOrderSummary items={items} pricing={pricing} />
        <SplitDialogMain>
          <fieldset disabled={isSubmitting} className="min-w-0 transition-opacity duration-150 disabled:opacity-50">
            <PaymentFields
              total={pricing.total}
              paymentMode={paymentMode}
              cashAmountInput={cashAmountInput}
              breakdown={breakdown}
              isPaymentValid={hasValidPayment}
              cardTitle={t("payment.terminal")}
              onPaymentModeChange={handlePaymentModeChange}
              onCashInputChange={handleCashInputChange}
              autoFocusCash
              onCashSubmit={() => void handleConfirm()}
            />
          </fieldset>
          <FormError message={formError} />
          <DialogActions
            cancelLabel={t("footer.cancel")}
            confirmLabel={t(isSubmitting ? "footer.saving" : "footer.pay")}
            isBusy={isSubmitting}
            isConfirmDisabled={isDisabled}
            onCancel={handleCloseRequest}
            onConfirm={() => void handleConfirm()}
          />
        </SplitDialogMain>
      </SplitDialogContent>
    </Dialog>
  );
}

export { CheckoutModal };
