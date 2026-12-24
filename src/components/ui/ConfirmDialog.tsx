import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface ConfirmDialogProps {
  /**
   * Whether the dialog is open. Controlled by the parent.
   */
  open: boolean;
  /**
   * Called when the user wants to close the dialog without confirming
   * (Cancel button, Escape key, click on overlay).
   */
  onOpenChange: (open: boolean) => void;
  /**
   * Title of the dialog. Should be a short imperative phrase, e.g. "Archivar grupo".
   */
  title: string;
  /**
   * Longer description / message explaining what will happen, e.g.
   * "¿Archivar 'Nivel de hielo'? Esta acción no se puede deshacer."
   */
  description: ReactNode;
  /**
   * Label of the confirm button. Defaults to a translation of "Confirm".
   */
  confirmLabel?: string;
  /**
   * Label of the cancel button. Defaults to a translation of "Cancel".
   */
  cancelLabel?: string;
  /**
   * Visual variant of the confirm button. `danger` for destructive actions
   * (archive, delete), `default` for neutral confirmations.
   */
  confirmVariant?: "default" | "danger";
  confirmIcon?: LucideIcon;
  /**
   * Whether the action is in flight. Disables both buttons and shows
   * a subtle indicator on the confirm button.
   */
  isLoading?: boolean;
  /**
   * Called when the user clicks the confirm button.
   */
  onConfirm: () => void;
}

export { ConfirmDialog };

/**
 * Generic confirmation dialog. Replaces `window.confirm` in flows that
 * run inside Tauri (where the native browser confirm is unreliable or
 * does not appear at all).
 *
 * Accessibility:
 * - The dialog has `role="alertdialog"` so screen readers announce it
 *   as requiring immediate attention.
 * - Focus is trapped inside the dialog by Radix and returns to the
 *   trigger element on close.
 * - Pressing Escape closes the dialog (treated as Cancel).
 */
function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel,
  confirmVariant = "default",
  confirmIcon: ConfirmIcon,
  isLoading = false,
  onConfirm,
}: ConfirmDialogProps) {
  const { t } = useTranslation("common");
  const [internalLoading, setInternalLoading] = useState(false);

  const handleConfirm = () => {
    setInternalLoading(true);
    try {
      onConfirm();
    } finally {
      // The parent usually triggers a state change that closes the dialog,
      // but we still reset the loading flag for the next open.
      setInternalLoading(false);
    }
  };

  const showLoading = isLoading || internalLoading;
  const resolvedConfirmLabel = confirmLabel ?? t("confirm");
  const resolvedCancelLabel = cancelLabel ?? t("cancel");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent role="alertdialog" inert={!open} className="max-w-md p-6">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <DialogFooter className="mt-6">
          <Button
            type="button"
            variant="secondary"
            size="medium"
            onClick={() => onOpenChange(false)}
            disabled={showLoading}
          >
            {resolvedCancelLabel}
          </Button>
          <Button
            type="button"
            variant={confirmVariant}
            size="medium"
            onClick={handleConfirm}
            disabled={showLoading}
            data-testid="confirm-dialog-confirm"
          >
            {ConfirmIcon ? <ConfirmIcon className="size-[18px]" aria-hidden="true" /> : null}
            {resolvedConfirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
