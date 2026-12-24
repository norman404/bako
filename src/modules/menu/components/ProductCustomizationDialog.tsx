import { useState } from "react";
import { Check, CircleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";

import { AmountList, AmountRow } from "@/components/ui/AmountList";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogTitle } from "@/components/ui/dialog";
import { DialogActions } from "@/components/ui/DialogActions";
import { HeadlineAmount } from "@/components/ui/HeadlineAmount";
import { SplitDialogAside, SplitDialogContent, SplitDialogMain } from "@/components/ui/SplitDialog";
import { Stepper } from "@/components/ui/Stepper";
import { Textarea } from "@/components/ui/textarea";
import { formatPosCurrency, formatSignedPosCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";
import type { Category } from "../category";
import {
  buildSelectedModifiers,
  createCustomizationSelection,
  findMissingGroup,
  getGroupSelection,
  isGroupAnswered,
  listCustomizationLines,
  selectOnlyOption,
  setGroupText,
  setOptionQuantity,
  toggleOption,
  type GroupSelection,
} from "../lib/customization-selection";
import { calculateItemUnitPrice } from "../lib/modifier-price";
import type { ModifierGroup, ModifierOption, SelectedModifier } from "../modifier-group";
import type { Product } from "../product";
import { CategoryMark } from "./CategoryMark";

interface ProductCustomizationDialogProps {
  product: Product;
  category?: Category;
  groups: ModifierGroup[];
  onConfirm: (modifiers: SelectedModifier[]) => void;
  onClose: () => void;
}

function ProductCustomizationDialog({
  product,
  category,
  groups,
  onConfirm,
  onClose,
}: ProductCustomizationDialogProps) {
  const { t } = useTranslation("menu");
  const [selection, setSelection] = useState(() => createCustomizationSelection(groups));

  const modifiers = buildSelectedModifiers(groups, selection);
  const missingGroup = findMissingGroup(groups, selection);
  const hasRequiredGroups = groups.some((group) => group.required);

  return (
    <Dialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <SplitDialogContent className="max-h-[min(720px,calc(100dvh-2.5rem))] min-h-[min(420px,calc(100dvh-2.5rem))]">
        <SplitDialogAside>
          <DialogTitle className="flex items-start gap-2.5 text-md">
            {category ? <CategoryMark name={category.name} color={category.color} /> : null}
            <span className="[overflow-wrap:anywhere]">{product.name}</span>
          </DialogTitle>
          <HeadlineAmount
            label={t("customizationDialog.total")}
            value={formatPosCurrency(calculateItemUnitPrice(product, modifiers))}
            className="mt-5"
          />
          <AmountList className="scrollbar-thin mt-5 min-h-0 gap-3 overflow-y-auto overscroll-contain text-sm">
            <AmountRow label={t("customizationDialog.basePrice")} value={formatPosCurrency(product.price)} />
            {listCustomizationLines(modifiers).map((line) => (
              <AmountRow
                key={line.key}
                label={line.label}
                value={line.amount === 0 ? null : formatSignedPosCurrency(line.amount)}
              />
            ))}
          </AmountList>
        </SplitDialogAside>

        <SplitDialogMain className="gap-0 overflow-hidden p-0 wide:gap-0 wide:p-0">
          <div className="scrollbar-thin grid min-h-0 content-start gap-6 overflow-y-auto overscroll-contain p-5 wide:p-6">
            {groups.map((group) => (
              <ModifierGroupSection
                key={group.id}
                group={group}
                selection={getGroupSelection(selection, group.id)}
                onSelect={(optionId) =>
                  setSelection((current) =>
                    group.type === "multiple"
                      ? toggleOption(current, group.id, optionId)
                      : selectOnlyOption(current, group.id, optionId),
                  )
                }
                onQuantityChange={(optionId, quantity) =>
                  setSelection((current) => setOptionQuantity(current, group, optionId, quantity))
                }
                onTextChange={(text) => setSelection((current) => setGroupText(current, group.id, text))}
              />
            ))}
          </div>
          <div className="mt-auto grid gap-3 border-t border-border px-5 pb-5 pt-4 wide:px-6 wide:pb-6">
            {hasRequiredGroups ? (
              <p role="status" className="flex min-h-5 items-center gap-2 text-sm font-medium text-warning">
                {missingGroup ? (
                  <>
                    <CircleAlert className="size-[18px] shrink-0" aria-hidden="true" />
                    {t("customizationDialog.missingGroup", { groupName: missingGroup.name })}
                  </>
                ) : null}
              </p>
            ) : null}
            <DialogActions
              cancelLabel={t("customizationDialog.cancelButton")}
              confirmLabel={t("customizationDialog.addButton")}
              isConfirmDisabled={missingGroup !== null}
              onCancel={onClose}
              onConfirm={() => onConfirm(modifiers)}
            />
          </div>
        </SplitDialogMain>
      </SplitDialogContent>
    </Dialog>
  );
}

interface ModifierGroupSectionProps {
  group: ModifierGroup;
  selection: GroupSelection;
  onSelect: (optionId: string) => void;
  onQuantityChange: (optionId: string, quantity: number) => void;
  onTextChange: (text: string) => void;
}

function ModifierGroupSection({
  group,
  selection,
  onSelect,
  onQuantityChange,
  onTextChange,
}: ModifierGroupSectionProps) {
  const { t } = useTranslation("menu");
  const isMultiple = group.type === "multiple";
  const canRepeat = isMultiple && group.allowRepeat;

  return (
    <section className="grid gap-1">
      <header className="flex min-h-6 items-center justify-between gap-3">
        <h3 className="min-w-0 text-base font-semibold [overflow-wrap:anywhere]">{group.name}</h3>
        {group.required ? (
          <Badge variant={isGroupAnswered(group, selection) ? "secondary" : "warning"}>
            {t("customizationDialog.requiredLabel")}
          </Badge>
        ) : null}
      </header>

      {group.type === "text" ? null : (
        <div
          role={isMultiple ? "group" : "radiogroup"}
          aria-label={group.name}
          className={cn("grid gap-x-4", canRepeat ? null : "grid-cols-2")}
        >
          {group.options.map((option) => {
            const quantity = selection.quantities.get(option.id) ?? 0;
            return (
              <div key={option.id} className="flex min-w-0 items-center gap-3">
                <ModifierOptionButton
                  option={option}
                  role={isMultiple ? "checkbox" : "radio"}
                  isSelected={quantity > 0}
                  onSelect={() => onSelect(option.id)}
                />
                {canRepeat && quantity > 0 ? (
                  <Stepper
                    value={quantity}
                    max={group.maxRepeat}
                    decreaseLabel={t("customizationDialog.decreaseOption", { optionName: option.name })}
                    increaseLabel={t("customizationDialog.increaseOption", { optionName: option.name })}
                    onDecrease={() => onQuantityChange(option.id, quantity - 1)}
                    onIncrease={() => onQuantityChange(option.id, quantity + 1)}
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      {group.type === "text" || group.type === "single_text" ? (
        <Textarea
          aria-label={group.name}
          value={selection.text}
          onChange={(event) => onTextChange(event.currentTarget.value)}
          placeholder={t("customizationDialog.commentsPlaceholder")}
          className="mt-1.5 min-h-[62px]"
        />
      ) : null}
    </section>
  );
}

interface ModifierOptionButtonProps {
  option: ModifierOption;
  role: "checkbox" | "radio";
  isSelected: boolean;
  onSelect: () => void;
}

function ModifierOptionButton({ option, role, isSelected, onSelect }: ModifierOptionButtonProps) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={isSelected}
      aria-label={option.name}
      onClick={onSelect}
      className="group flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-control text-left"
    >
      <span
        aria-hidden="true"
        className={cn(
          "grid size-5 shrink-0 place-items-center border-[1.5px] transition-colors duration-150",
          role === "radio" ? "rounded-full" : "rounded-sm",
          isSelected
            ? "border-primary bg-primary text-on-primary"
            : "border-input group-hover:border-text-dim group-hover:bg-hover",
        )}
      >
        {isSelected ? <OptionMark role={role} /> : null}
      </span>
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{option.name}</span>
      {option.priceDelta === 0 ? null : (
        <span className="shrink-0 text-text-secondary">{formatSignedPosCurrency(option.priceDelta)}</span>
      )}
    </button>
  );
}

function OptionMark({ role }: { role: "checkbox" | "radio" }) {
  return role === "checkbox" ? (
    <Check className="size-3.5" strokeWidth={3} />
  ) : (
    <span className="size-2 rounded-full bg-current" />
  );
}

export { ProductCustomizationDialog };
