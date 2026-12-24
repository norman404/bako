import { useState } from "react";
import { CircleAlert, LoaderCircle, Printer } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/FieldError";
import { Notice } from "@/components/ui/Notice";
import { Stepper } from "@/components/ui/Stepper";
import type {
  CommandItemSelection,
  OrderDetail,
  OrderDetailItem,
  OrderDetailItemModifier,
} from "../order-management";
import { useOrderDetail } from "../use-order-management";
import { OrderDetailFallback } from "./OrderDetailFallback";

type PrintCommand = (orderDetail: OrderDetail, selections: CommandItemSelection[]) => Promise<boolean>;

interface CommandReprintDialogProps {
  orderId: string;
  onClose: () => void;
  onPrint: PrintCommand;
}

export function CommandReprintDialog({ orderId, onClose, onPrint }: CommandReprintDialogProps) {
  const { t } = useTranslation("shift");
  const { data: orderDetail, isError, refetch } = useOrderDetail(orderId);

  return (
    <Dialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="grid max-w-[480px] grid-rows-[auto_minmax(0,1fr)] gap-5 p-6"
      >
        {orderDetail ? (
          <CommandReprintForm key={orderDetail.id} orderDetail={orderDetail} onClose={onClose} onPrint={onPrint} />
        ) : (
          <OrderDetailFallback
            title={t("reprintCommand")}
            isError={isError}
            onRetry={() => void refetch()}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function formatModifier(modifier: OrderDetailItemModifier): string {
  const value = [modifier.optionName, modifier.textValue].filter(Boolean).join(" — ");
  return value ? `${modifier.groupName}: ${value}` : modifier.groupName;
}

function selectEveryItem(orderDetail: OrderDetail): CommandItemSelection[] {
  return orderDetail.items.map((item) => ({ orderItemId: item.id, quantity: item.quantity }));
}

interface CommandReprintFormProps {
  orderDetail: OrderDetail;
  onClose: () => void;
  onPrint: PrintCommand;
}

function CommandReprintForm({ orderDetail, onClose, onPrint }: CommandReprintFormProps) {
  const { t } = useTranslation("shift");
  const [selections, setSelections] = useState(() => selectEveryItem(orderDetail));
  const [isPrinting, setIsPrinting] = useState(false);

  const quantityByItemId = new Map(selections.map((selection) => [selection.orderItemId, selection.quantity]));
  const hasSelection = selections.length > 0;
  const isEverythingSelected = selections.length === orderDetail.items.length;

  function handleToggle(item: OrderDetailItem, isSelected: boolean) {
    setSelections((current) =>
      isSelected
        ? [...current, { orderItemId: item.id, quantity: item.quantity }]
        : current.filter((selection) => selection.orderItemId !== item.id),
    );
  }

  function handleQuantityChange(itemId: string, quantity: number) {
    setSelections((current) =>
      current.map((selection) => (selection.orderItemId === itemId ? { ...selection, quantity } : selection)),
    );
  }

  async function handlePrint() {
    if (!hasSelection || isPrinting) return;
    setIsPrinting(true);
    try {
      const didPrint = await onPrint(orderDetail, selections);
      if (didPrint) onClose();
    } finally {
      setIsPrinting(false);
    }
  }

  return (
    <>
      <header className="flex items-center justify-between gap-3">
        <DialogTitle>{t("commandSelectionTitle", { ticketNumber: orderDetail.ticketNumber })}</DialogTitle>
        {orderDetail.isVoided ? null : (
          <Button
            variant="ghost"
            size="medium"
            className="-my-2 -mr-3 px-3"
            disabled={isPrinting}
            onClick={() => setSelections(isEverythingSelected ? [] : selectEveryItem(orderDetail))}
          >
            {t(isEverythingSelected ? "clearCommandSelection" : "selectAllCommandItems")}
          </Button>
        )}
      </header>

      {orderDetail.isVoided ? (
        <Notice icon={CircleAlert} tone="danger">
          {t("reprintCommandUnavailable")}
        </Notice>
      ) : (
        <ul className="scrollbar-thin -mx-1 min-h-0 overflow-y-auto overscroll-contain px-1">
          {orderDetail.items.map((item, index) => (
            <CommandItemRow
              key={item.id}
              item={item}
              line={index + 1}
              quantity={quantityByItemId.get(item.id) ?? null}
              disabled={isPrinting}
              onToggle={(isSelected) => handleToggle(item, isSelected)}
              onQuantityChange={(quantity) => handleQuantityChange(item.id, quantity)}
            />
          ))}
        </ul>
      )}

      {orderDetail.isVoided || hasSelection ? null : <FieldError message={t("commandSelectionRequired")} />}

      <footer className="flex justify-end gap-2.5">
        <Button variant="secondary" size="medium" onClick={onClose} disabled={isPrinting}>
          {t("cancel")}
        </Button>
        <Button
          variant="cta"
          size="medium"
          onClick={() => void handlePrint()}
          disabled={!hasSelection || orderDetail.isVoided || isPrinting}
          aria-busy={isPrinting}
        >
          {isPrinting ? (
            <LoaderCircle className="size-[18px] animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <Printer className="size-[18px]" aria-hidden="true" />
          )}
          {t(isPrinting ? "printingCommand" : "printCommand")}
        </Button>
      </footer>
    </>
  );
}

interface CommandItemRowProps {
  item: OrderDetailItem;
  line: number;
  quantity: number | null;
  disabled: boolean;
  onToggle: (isSelected: boolean) => void;
  onQuantityChange: (quantity: number) => void;
}

function CommandItemRow({ item, line, quantity, disabled, onToggle, onQuantityChange }: CommandItemRowProps) {
  const { t } = useTranslation(["shift", "order"]);
  const { productName } = item;
  const checkboxId = `command-item-${item.id}`;

  return (
    <li className="flex min-h-15 items-center gap-2.5 py-1.5">
      <Checkbox
        id={checkboxId}
        checked={quantity !== null}
        disabled={disabled}
        aria-label={t("selectCommandItem", { productName, line })}
        onCheckedChange={(checked) => onToggle(checked === true)}
      />
      <label htmlFor={checkboxId} className="grid min-w-0 flex-1 cursor-pointer gap-0.5 [overflow-wrap:anywhere]">
        {productName}
        {item.modifiers.map((modifier, index) => (
          <span key={`${modifier.groupName}-${modifier.optionName}-${index}`} className="text-xs text-text-secondary">
            {formatModifier(modifier)}
          </span>
        ))}
      </label>
      {quantity !== null && item.quantity > 1 ? (
        <Stepper
          value={quantity}
          min={1}
          max={item.quantity}
          disabled={disabled}
          decreaseLabel={t("order:cart.decreaseAriaLabel", { productName })}
          increaseLabel={t("order:cart.increaseAriaLabel", { productName })}
          onDecrease={() => onQuantityChange(quantity - 1)}
          onIncrease={() => onQuantityChange(quantity + 1)}
        />
      ) : (
        <span className="w-30 text-center font-semibold text-text-muted">{item.quantity}</span>
      )}
    </li>
  );
}
