import { LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface DialogActionsProps {
  cancelLabel: string;
  confirmLabel: string;
  isBusy?: boolean;
  isConfirmDisabled?: boolean;
  className?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

function DialogActions({
  cancelLabel,
  confirmLabel,
  isBusy = false,
  isConfirmDisabled = false,
  className,
  onCancel,
  onConfirm,
}: DialogActionsProps) {
  return (
    <footer className={cn("mt-auto grid grid-cols-[1fr_1.6fr] gap-2.5", className)}>
      <Button variant="secondary" size="large" className="px-4" onClick={onCancel} disabled={isBusy}>
        {cancelLabel}
      </Button>
      <Button
        variant="cta"
        size="large"
        className="px-4"
        onClick={onConfirm}
        disabled={isBusy || isConfirmDisabled}
        aria-busy={isBusy}
      >
        {isBusy ? (
          <LoaderCircle className="size-[18px] animate-spin motion-reduce:animate-none" aria-hidden="true" />
        ) : null}
        {confirmLabel}
      </Button>
    </footer>
  );
}

export { DialogActions };
