import { Dialog, DialogContent } from "@/components/ui/dialog";
import { FormError } from "@/components/ui/FormError";
import type { CartItem, CartPricing } from "@/modules/order";
import { CheckoutModalFooter } from "./CheckoutModal.Footer";
import { CheckoutModalOrderSummary } from "./CheckoutModal.OrderSummary";
import { CheckoutModalPayment } from "./CheckoutModal.Payment";
import type { CreateOrderInput } from "../use-checkout";
import { useCheckoutForm } from "../use-checkout-form";

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  pricing: CartPricing;
  orderName: string;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirmCheckout: (input: CreateOrderInput) => Promise<void>;
}

function CheckoutModal({
  open,
  items,
  pricing,
  orderName,
  isSubmitting = false,
  onClose,
  onConfirmCheckout,
}: CheckoutModalProps) {
  const {
    paymentMode,
    cashAmountInput,
    formError,
    cashAppliedAmount,
    cardAmount,
    changeAmount,
    paymentValidationMessage,
    isDisabled,
    handleCloseRequest,
    handlePaymentModeChange,
    handleCashInputChange,
    handleConfirm,
  } = useCheckoutForm({
    open,
    items,
    orderName,
    pricing,
    isSubmitting,
    onClose,
    onConfirmCheckout,
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen && !isSubmitting) handleCloseRequest();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="grid max-w-[780px] grid-cols-[252px_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] wide:grid-cols-[300px_minmax(0,1fr)]"
        onInteractOutside={(event) => {
          if (isSubmitting) event.preventDefault();
        }}
      >
        <CheckoutModalOrderSummary items={items} pricing={pricing} />
        <section className="scrollbar-thin flex min-h-0 min-w-0 flex-col gap-4 overflow-y-auto p-5 wide:gap-5 wide:p-6">
          <fieldset disabled={isSubmitting} className="min-w-0 transition-opacity duration-150 disabled:opacity-50">
            <CheckoutModalPayment
              total={pricing.total}
              paymentMode={paymentMode}
              cashAmountInput={cashAmountInput}
              cashAppliedAmount={cashAppliedAmount}
              cardAmount={cardAmount}
              changeAmount={changeAmount}
              isPaymentValid={paymentValidationMessage === null}
              onPaymentModeChange={handlePaymentModeChange}
              onCashInputChange={handleCashInputChange}
            />
          </fieldset>
          <FormError message={formError} />
          <CheckoutModalFooter
            isDisabled={isDisabled}
            isSubmitting={isSubmitting}
            onClose={handleCloseRequest}
            onConfirm={handleConfirm}
          />
        </section>
      </DialogContent>
    </Dialog>
  );
}

export { CheckoutModal };
