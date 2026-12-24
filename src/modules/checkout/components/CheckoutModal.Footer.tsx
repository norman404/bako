import { LoaderCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";

interface CheckoutModalFooterProps {
  isDisabled: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

function CheckoutModalFooter({ isDisabled, isSubmitting, onClose, onConfirm }: CheckoutModalFooterProps) {
  const { t } = useTranslation("checkout");

  return (
    <footer className="mt-auto grid grid-cols-[1fr_1.6fr] gap-2.5">
      <Button variant="secondary" size="large" onClick={onClose} disabled={isSubmitting}>
        {t("footer.cancel")}
      </Button>
      <Button variant="cta" size="large" onClick={() => void onConfirm()} disabled={isDisabled} aria-busy={isSubmitting}>
        {isSubmitting ? <LoaderCircle className="size-[18px] animate-spin" aria-hidden="true" /> : null}
        {t(isSubmitting ? "footer.saving" : "footer.pay")}
      </Button>
    </footer>
  );
}

export { CheckoutModalFooter };
