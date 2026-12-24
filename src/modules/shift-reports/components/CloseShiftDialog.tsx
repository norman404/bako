import { useState } from "react";
import { Bike, CircleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { AmountList } from "@/components/ui/AmountList";
import { Dialog, DialogTitle } from "@/components/ui/dialog";
import { DialogActions } from "@/components/ui/DialogActions";
import { HeadlineAmount } from "@/components/ui/HeadlineAmount";
import { Notice } from "@/components/ui/Notice";
import { ResultBox } from "@/components/ui/ResultBox";
import { SplitDialogAside, SplitDialogContent, SplitDialogMain } from "@/components/ui/SplitDialog";
import { formatPosCurrency, formatSignedPosCurrency } from "@/lib/currency";
import { parseProductPriceInput } from "@/modules/menu";
import { useCloseShift, useShiftReport } from "../use-shift-reports";
import { classifyCashDifference } from "../lib/shift-cash";
import { translateShiftError } from "../lib/translate-shift-error";
import { CASH_DIFFERENCE_DISPLAY } from "./cash-difference-display";
import { CashField } from "./CashField";
import { CashSummaryRows } from "./CashSummaryRows";

interface CloseShiftDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shiftId: string | null;
  onClosed?: (shiftId: string) => void;
}

export function CloseShiftDialog({ open, onOpenChange, shiftId, onClosed }: CloseShiftDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <SplitDialogContent>
        {shiftId ? (
          <CloseShiftForm
            shiftId={shiftId}
            onClose={() => onOpenChange(false)}
            onClosed={() => {
              onOpenChange(false);
              onClosed?.(shiftId);
            }}
          />
        ) : null}
      </SplitDialogContent>
    </Dialog>
  );
}

interface CloseShiftFormProps {
  shiftId: string;
  onClose: () => void;
  onClosed: () => void;
}

function CloseShiftForm({ shiftId, onClose, onClosed }: CloseShiftFormProps) {
  const { t } = useTranslation("shift");
  const { data: report, isLoading, isError } = useShiftReport(shiftId);
  const closeShift = useCloseShift();
  const [countedInput, setCountedInput] = useState("");

  const countedCash = parseProductPriceInput(countedInput);
  const isValid = countedCash !== null && countedCash >= 0;
  const isReportReady = report !== undefined && !isLoading && !isError;
  const difference = isValid && report ? countedCash - report.expectedCash : null;

  async function handleConfirm() {
    if (countedCash === null || !isValid || !isReportReady) return;
    try {
      await closeShift.mutateAsync({ shiftId, countedCash });
      toast.success(t("closeShift"));
      onClosed();
    } catch (error) {
      toast.error(translateShiftError(error, t));
    }
  }

  return (
    <>
      <SplitDialogAside>
        <DialogTitle className="text-md">{t("closeShift")}</DialogTitle>
        <HeadlineAmount
          label={t("expectedCash")}
          value={report ? formatPosCurrency(report.expectedCash) : "—"}
          className="mt-5"
        />
        {report ? (
          <AmountList className="mt-5 gap-2.5 text-sm">
            <CashSummaryRows report={report} />
          </AmountList>
        ) : null}
      </SplitDialogAside>

      <SplitDialogMain>
        <CashField
          id="counted-cash"
          label={t("countedCashLabel")}
          value={countedInput}
          onChange={setCountedInput}
          disabled={closeShift.isPending}
          error={countedInput.length > 0 && !isValid ? t("countedCashInvalid") : null}
        />
        <DifferenceResult difference={difference} />
        {report && report.pendingDeliveries > 0 ? (
          <Notice icon={Bike}>{t("pendingDeliveries", { count: report.pendingDeliveries })}</Notice>
        ) : null}
        {isError ? (
          <Notice icon={CircleAlert} tone="danger">
            {t("cashSummaryLoadFailed")}
          </Notice>
        ) : null}
        <DialogActions
          cancelLabel={t("cancel")}
          confirmLabel={t("closeButton")}
          isBusy={closeShift.isPending}
          isConfirmDisabled={!isValid || !isReportReady}
          onCancel={onClose}
          onConfirm={() => void handleConfirm()}
        />
      </SplitDialogMain>
    </>
  );
}

function DifferenceResult({ difference }: { difference: number | null }) {
  const { t } = useTranslation("shift");
  if (difference === null) return <ResultBox label={t("cashDifference")} value={null} />;

  const { labelKey, tone } = CASH_DIFFERENCE_DISPLAY[classifyCashDifference(difference)];
  return <ResultBox label={t(labelKey)} value={formatSignedPosCurrency(difference)} tone={tone} />;
}
