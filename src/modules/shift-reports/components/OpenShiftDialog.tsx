import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { DialogActions } from "@/components/ui/DialogActions";
import { parseProductPriceInput } from "@/modules/menu";
import { useOpenShift } from "../use-shift-reports";
import { translateShiftError } from "../lib/translate-shift-error";
import { CashField } from "./CashField";

interface OpenShiftDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function OpenShiftDialog({ open, onOpenChange }: OpenShiftDialogProps) {
  const { t } = useTranslation("shift");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="grid max-w-[420px] gap-5 p-6">
        <DialogTitle>{t("openShift")}</DialogTitle>
        <OpenShiftForm onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function OpenShiftForm({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation("shift");
  const openShift = useOpenShift();
  const [amountInput, setAmountInput] = useState("");

  const openingCash = parseProductPriceInput(amountInput);
  const isValid = openingCash !== null && openingCash > 0;

  async function handleConfirm() {
    if (openingCash === null || !isValid) return;
    try {
      await openShift.mutateAsync(openingCash);
      toast.success(t("openShift"));
      onClose();
    } catch (error) {
      toast.error(translateShiftError(error, t));
    }
  }

  return (
    <>
      <CashField
        id="opening-cash"
        label={t("openingCashLabel")}
        value={amountInput}
        onChange={setAmountInput}
        disabled={openShift.isPending}
        error={amountInput.length > 0 && !isValid ? t("openingCashInvalid") : null}
      />
      <DialogActions
        cancelLabel={t("cancel")}
        confirmLabel={t("openButton")}
        isBusy={openShift.isPending}
        isConfirmDisabled={!isValid}
        onCancel={onClose}
        onConfirm={() => void handleConfirm()}
      />
    </>
  );
}
