import { useState } from "react";
import { ArrowDown, ArrowUp, Banknote, Pencil, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { AmountList, AmountRow } from "@/components/ui/AmountList";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Dialog, DialogTitle } from "@/components/ui/dialog";
import { DialogActions } from "@/components/ui/DialogActions";
import { EmptyState } from "@/components/ui/EmptyState";
import { FieldError } from "@/components/ui/FieldError";
import { FormField } from "@/components/ui/FormField";
import { HeadlineAmount } from "@/components/ui/HeadlineAmount";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SplitDialogAside, SplitDialogContent, SplitDialogMain } from "@/components/ui/SplitDialog";
import { formatSignedPosCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { parseProductPriceInput } from "@/modules/menu";
import {
  useAddCashMovement,
  useCashMovements,
  useDeleteCashMovement,
  useUpdateCashMovement,
} from "../use-shift-reports";
import { getSignedAmount, sumCashMovements } from "../lib/shift-cash";
import { translateShiftError } from "../lib/translate-shift-error";
import type { CashMovement, CashMovementType } from "../shift";
import { CashField } from "./CashField";

interface CashMovementsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shiftId: string;
}

interface MovementDraft {
  id: string | null;
  type: CashMovementType;
  amountInput: string;
  reason: string;
}

const EMPTY_DRAFT: MovementDraft = { id: null, type: "expense", amountInput: "", reason: "" };
const REASON_INPUT_ID = "cash-movement-reason";
const REASON_ERROR_ID = "cash-movement-reason-error";
const MIN_REASON_LENGTH = 3;

export function CashMovementsDialog({ open, onOpenChange, shiftId }: CashMovementsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <SplitDialogContent asideSize="large">
        <CashMovementsPanel shiftId={shiftId} onClose={() => onOpenChange(false)} />
      </SplitDialogContent>
    </Dialog>
  );
}

interface CashMovementsPanelProps {
  shiftId: string;
  onClose: () => void;
}

function CashMovementsPanel({ shiftId, onClose }: CashMovementsPanelProps) {
  const { t } = useTranslation(["shift", "common"]);
  const { data: movements = [], isSuccess } = useCashMovements(shiftId);
  const addMovement = useAddCashMovement();
  const updateMovement = useUpdateCashMovement();
  const deleteMovement = useDeleteCashMovement();
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [movementToDelete, setMovementToDelete] = useState<CashMovement | null>(null);

  const amount = parseProductPriceInput(draft.amountInput);
  const isAmountValid = amount !== null && amount > 0;
  const reason = draft.reason.trim();
  const isReasonValid = reason.length >= MIN_REASON_LENGTH;
  const reasonError = draft.reason.length > 0 && !isReasonValid ? t("cashMovementReasonInvalid") : null;
  const isEditing = draft.id !== null;
  const isSaving = addMovement.isPending || updateMovement.isPending;

  async function handleSubmit() {
    if (amount === null || !isAmountValid || !isReasonValid || isSaving) return;
    try {
      if (draft.id) await updateMovement.mutateAsync({ id: draft.id, shiftId, input: { amount, reason } });
      else await addMovement.mutateAsync({ shiftId, input: { type: draft.type, amount, reason } });
      toast.success(t("cashMovementSaved"));
      setDraft(EMPTY_DRAFT);
    } catch (error) {
      toast.error(translateShiftError(error, t));
    }
  }

  async function handleDelete(movement: CashMovement) {
    try {
      await deleteMovement.mutateAsync({ id: movement.id, shiftId });
      toast.success(t("cashMovementDeleted"));
      if (draft.id === movement.id) setDraft(EMPTY_DRAFT);
      setMovementToDelete(null);
    } catch (error) {
      toast.error(translateShiftError(error, t));
    }
  }

  return (
    <>
      <SplitDialogAside>
        <DialogTitle className="text-md">{t("cashMovementsTitle")}</DialogTitle>
        {isSuccess && movements.length === 0 ? (
          <EmptyState className="my-auto grid justify-items-center gap-3 px-0">
            <Banknote className="size-8" aria-hidden="true" />
            {t("noCashMovements")}
          </EmptyState>
        ) : null}
        {movements.length > 0 ? (
          <MovementSummary
            movements={movements}
            editingId={draft.id}
            onEdit={(movement) =>
              setDraft({
                id: movement.id,
                type: movement.type,
                amountInput: (movement.amount / 100).toFixed(2),
                reason: movement.reason,
              })
            }
            onDelete={setMovementToDelete}
          />
        ) : null}
      </SplitDialogAside>

      <SplitDialogMain>
        <SegmentedControl
          size="large"
          ariaLabel={t("cashMovementType")}
          options={[
            { value: "expense", label: t("cashMovementExpense"), icon: ArrowDown },
            { value: "income", label: t("cashMovementIncome"), icon: ArrowUp },
          ]}
          activeValue={draft.type}
          onSelect={(value) => setDraft({ ...draft, type: value as CashMovementType })}
        />
        <CashField
          id="cash-movement-amount"
          label={t("cashMovementAmount")}
          value={draft.amountInput}
          autoFocus
          onChange={(amountInput) => setDraft({ ...draft, amountInput })}
          error={draft.amountInput.length > 0 && !isAmountValid ? t("cashMovementAmountInvalid") : null}
        />
        <FormField label={t("cashMovementReason")} htmlFor={REASON_INPUT_ID} className="[&>label]:leading-5">
          <Input
            id={REASON_INPUT_ID}
            value={draft.reason}
            placeholder={t("cashMovementReasonPlaceholder")}
            autoComplete="off"
            aria-invalid={reasonError !== null}
            aria-describedby={reasonError ? REASON_ERROR_ID : undefined}
            onChange={(event) => setDraft({ ...draft, reason: event.currentTarget.value })}
          />
          <FieldError id={REASON_ERROR_ID} message={reasonError} />
        </FormField>
        <DialogActions
          cancelLabel={isEditing ? t("cancelEdit") : t("common:close")}
          confirmLabel={isEditing ? t("updateCashMovement") : t("addCashMovement")}
          isBusy={isSaving}
          isConfirmDisabled={!isAmountValid || !isReasonValid}
          onCancel={isEditing ? () => setDraft(EMPTY_DRAFT) : onClose}
          onConfirm={() => void handleSubmit()}
        />
      </SplitDialogMain>

      {movementToDelete ? (
        <ConfirmDialog
          open
          onOpenChange={() => setMovementToDelete(null)}
          title={t("deleteMovementConfirm")}
          description={`${movementToDelete.reason}, ${formatSignedPosCurrency(getSignedAmount(movementToDelete))}`}
          confirmLabel={t("deleteMovement")}
          confirmVariant="danger"
          confirmIcon={Trash2}
          isLoading={deleteMovement.isPending}
          onConfirm={() => void handleDelete(movementToDelete)}
        />
      ) : null}
    </>
  );
}

interface MovementSummaryProps {
  movements: CashMovement[];
  editingId: string | null;
  onEdit: (movement: CashMovement) => void;
  onDelete: (movement: CashMovement) => void;
}

function MovementSummary({ movements, editingId, onEdit, onDelete }: MovementSummaryProps) {
  const { t } = useTranslation("shift");
  const totals = sumCashMovements(movements);

  return (
    <>
      <HeadlineAmount label={t("cashMovementsNet")} value={formatSignedPosCurrency(totals.net)} className="mt-5" />
      <AmountList className="mt-5 gap-2.5 text-sm">
        <AmountRow label={t("cashMovementsIn")} value={formatSignedPosCurrency(totals.income)} />
        <AmountRow label={t("cashMovementsOut")} value={formatSignedPosCurrency(-totals.expense)} />
      </AmountList>
      <ul className="scrollbar-thin -mx-3 mt-4 grid min-h-0 content-start gap-0.5 overflow-y-auto overscroll-contain">
        {movements.map((movement) => {
          const Icon = movement.type === "income" ? ArrowUp : ArrowDown;
          return (
            <li
              key={movement.id}
              className={cn(
                "flex min-h-15 items-center gap-3 rounded-control py-2 pl-3",
                movement.id === editingId && "bg-fill",
              )}
            >
              <Icon className="size-4 shrink-0 text-text-secondary" aria-hidden="true" />
              <p className="grid min-w-0 flex-1 gap-0.5">
                <span className="font-[550] leading-5 [overflow-wrap:anywhere]">{movement.reason}</span>{" "}
                <span className="text-xs text-text-secondary">
                  {formatSignedPosCurrency(getSignedAmount(movement))}
                </span>
              </p>
              <span className="flex shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onEdit(movement)}
                  aria-label={t("editMovementNamed", { reason: movement.reason })}
                >
                  <Pencil className="size-[18px]" aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="hover:text-danger"
                  onClick={() => onDelete(movement)}
                  aria-label={t("deleteMovementNamed", { reason: movement.reason })}
                >
                  <Trash2 className="size-[18px]" aria-hidden="true" />
                </Button>
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}
