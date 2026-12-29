import { LoaderCircle, Trash2, Undo2, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";

import { AmountList, AmountRow } from "@/components/ui/AmountList";
import { Button } from "@/components/ui/button";
import { Stepper } from "@/components/ui/Stepper";
import { formatPosCurrency, formatSignedPosCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { useFeatureFlagsStore } from "@/modules/feature-flags";
import { CartLine, getLinePricing, useOrderStore, type CartItem } from "@/modules/order";
import type { Promotion } from "@/modules/promotions";
import { describeModifiers } from "../lib/describe-modifiers";
import { summarizeReopenedOrder, type ReopenedLine } from "../lib/reopened-order";
import { translateShiftError } from "../lib/translate-shift-error";
import type { OrderDetail } from "../order-management";
import { NO_REFUND, settlePayments } from "../order-settlement";
import { useReopenedOrderStore } from "../reopened-order-store";
import { useReopenOrder } from "../use-order-management";
import { SettleOrderDialog, type Settlement } from "./SettleOrderDialog";

interface ReopenedCartProps {
  order: OrderDetail;
  items: CartItem[];
  promotions: Promotion[];
  promotionsEnabled: boolean;
  onSaved: (order: OrderDetail, addedItems: CartItem[]) => void;
}

const NOTHING_TO_SETTLE: Settlement = { collected: [], refund: NO_REFUND, reason: null };

export function ReopenedCart({ order, items, promotions, promotionsEnabled, onSaved }: ReopenedCartProps) {
  const { t } = useTranslation("shift");
  const showModifiers = useFeatureFlagsStore((state) => state.flags.modifier_groups_enabled ?? false);
  const { keptQuantities, setKeptQuantity, close } = useReopenedOrderStore(
    useShallow((state) => ({
      keptQuantities: state.keptQuantities,
      setKeptQuantity: state.setKeptQuantity,
      close: state.close,
    })),
  );
  const { activeLineId, toggleLine, increaseQuantity, decreaseQuantity, removeItem } = useOrderStore(
    useShallow((state) => ({
      activeLineId: state.activeLineId,
      toggleLine: state.toggleLine,
      increaseQuantity: state.incrementItemQuantity,
      decreaseQuantity: state.decrementItemQuantity,
      removeItem: state.removeItem,
    })),
  );
  const [isSettling, setIsSettling] = useState(false);
  const reopenOrder = useReopenOrder();

  const summary = summarizeReopenedOrder(order, keptQuantities, {
    items,
    promotions,
    applyDiscounts: promotionsEnabled,
  });
  const { pricing, difference, hasChanges, isEmpty } = summary;
  const keptLines = summary.lines.filter((line) => line.keptQuantity > 0);
  const removedLines = summary.lines.filter((line) => line.removedQuantity > 0);

  async function save({ collected, refund, reason }: Settlement) {
    const saved = await reopenOrder.mutateAsync({
      orderId: order.id,
      input: {
        items: pricing.items,
        promotions: pricing.promotions,
        payments: settlePayments(order.payments, collected, refund),
        reason,
      },
      guard: { seenChanges: order.changes.length },
    });
    close();
    toast.success(t("orderUpdated", { ticketNumber: order.ticketNumber }));
    onSaved(saved, items);
  }

  function handleConfirm() {
    if (difference !== 0) {
      setIsSettling(true);
      return;
    }
    save(NOTHING_TO_SETTLE).catch((error: unknown) => toast.error(translateShiftError(error, t)));
  }

  return (
    <aside
      aria-label={t("reopen.title", { ticketNumber: order.ticketNumber })}
      className="flex min-h-0 min-w-0 flex-col bg-surface-raised"
    >
      <fieldset
        disabled={reopenOrder.isPending}
        aria-busy={reopenOrder.isPending}
        className="flex min-h-0 min-w-0 flex-1 flex-col"
      >
        <header className="shrink-0 px-3 pb-2.5 wide:px-4 wide:pb-3">
          <div className="flex h-17 items-center justify-between gap-3 short:h-15" data-tauri-drag-region>
            <h2 className="pointer-events-none text-md font-semibold tracking-[-0.008em]">
              {t("reopen.title", { ticketNumber: order.ticketNumber })}
            </h2>
            <Button variant="ghost" size="medium" className="-mr-2 px-2" onClick={close}>
              <X className="size-[18px]" aria-hidden="true" />
              {t(hasChanges ? "reopen.discard" : "cancel")}
            </Button>
          </div>
          {order.orderName ? (
            <p className="-mt-2 text-text-secondary [overflow-wrap:anywhere]">{order.orderName}</p>
          ) : null}
        </header>

        <div className="scrollbar-thin min-h-0 flex-1 scroll-py-1 overflow-y-auto overscroll-contain px-2 py-1">
          {keptLines.length > 0 ? (
            <LineGroup title={t("reopen.paid")}>
              {keptLines.map((line) => (
                <PaidLine
                  key={line.item.id}
                  line={line}
                  isOpen={line.item.id === activeLineId}
                  onToggle={() => toggleLine(line.item.id)}
                  onQuantityChange={(quantity) => setKeptQuantity(line.item.id, quantity)}
                />
              ))}
            </LineGroup>
          ) : null}
          {removedLines.length > 0 ? (
            <LineGroup title={t("reopen.removed")}>
              {removedLines.map((line) => (
                <RemovedLine
                  key={line.item.id}
                  line={line}
                  onRestore={() => setKeptQuantity(line.item.id, line.item.quantity)}
                />
              ))}
            </LineGroup>
          ) : null}
          {items.length > 0 ? (
            <LineGroup title={t("reopen.new")}>
              {items.map((item) => (
                <CartLine
                  key={item.lineId}
                  item={item}
                  pricing={getLinePricing(pricing.additionsPricing, item.lineId)}
                  isOpen={item.lineId === activeLineId}
                  showModifiers={showModifiers}
                  onToggle={() => toggleLine(item.lineId)}
                  onIncrease={() => increaseQuantity(item.lineId)}
                  onDecrease={() => decreaseQuantity(item.lineId)}
                  onRemove={() => removeItem(item.lineId)}
                />
              ))}
            </LineGroup>
          ) : null}
        </div>

        <footer className="shrink-0 px-3 pb-3 pt-2.5 wide:px-4 wide:pb-4 wide:pt-3.5">
          {difference === 0 ? null : (
            <AmountList className="mb-2.5 gap-1 text-sm">
              <AmountRow label={t("orderTotal")} value={formatPosCurrency(pricing.total)} />
              <AmountRow label={t("reopen.paid")} value={formatPosCurrency(order.total)} />
            </AmountList>
          )}
          <p role="status" className="mb-3.5 flex items-center justify-between gap-3 short:mb-2.5">
            <span className="font-semibold leading-tight">{t(isEmpty ? "reopen.emptyOrder" : amountLabel(difference))}</span>{" "}
            {isEmpty ? null : (
              <span className="shrink-0 text-display font-[640] leading-none tracking-[-0.03em] short:text-[30px]">
                {formatPosCurrency(difference === 0 ? pricing.total : Math.abs(difference))}
              </span>
            )}
          </p>
          <Button
            variant="cta"
            size="large"
            className="w-full"
            disabled={!hasChanges || isEmpty}
            onClick={handleConfirm}
          >
            {reopenOrder.isPending ? (
              <LoaderCircle className="size-[18px] animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : null}
            {t(confirmLabel(difference))}
          </Button>
        </footer>
      </fieldset>

      {isSettling ? (
        <SettleOrderDialog
          order={order}
          summary={summary}
          addedItems={items}
          isSaving={reopenOrder.isPending}
          onClose={() => setIsSettling(false)}
          onSettle={save}
        />
      ) : null}
    </aside>
  );
}

function amountLabel(difference: number): string {
  if (difference === 0) return "orderTotal";
  return difference > 0 ? "reopen.toCharge" : "reopen.toRefund";
}

function confirmLabel(difference: number): string {
  if (difference === 0) return "saveChanges";
  return difference > 0 ? "reopen.charge" : "reopen.refund";
}

function LineGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-3">
      <h3 className="px-1 pb-1 text-xs font-medium text-text-dim wide:px-2">{title}</h3>
      <ul className="grid gap-0.5">{children}</ul>
    </section>
  );
}

interface PaidLineProps {
  line: ReopenedLine;
  isOpen: boolean;
  onToggle: () => void;
  onQuantityChange: (quantity: number) => void;
}

function PaidLine({ line, isOpen, onToggle, onQuantityChange }: PaidLineProps) {
  const { t } = useTranslation(["shift", "order"]);
  const { item, keptQuantity, netTotal } = line;
  const { productName } = item;
  const grossTotal = item.unitPrice * keptQuantity;
  const details = [
    ...describeModifiers(item.modifiers),
    ...item.children.map((child) => `${child.productName} ×${(child.quantity / item.quantity) * keptQuantity}`),
  ];

  return (
    <li className={cn("rounded-xl transition-colors duration-200", isOpen && "my-0.5 bg-fill")}>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggle}
        className={cn(
          "grid min-h-12 w-full cursor-pointer grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-2 rounded-xl py-2 pl-2 pr-2.5 text-left transition-colors duration-150",
          isOpen ? "font-semibold" : "font-medium hover:bg-hover",
        )}
      >
        <span className={cn("text-center font-semibold", isOpen ? "text-text" : "text-text-dim")}>{keptQuantity}</span>{" "}
        <span className="min-w-0 [overflow-wrap:anywhere]">
          {productName}{" "}
          {details.length > 0 ? (
            <span className={cn("mt-1 block text-xs font-[450]", isOpen ? "text-text-secondary" : "text-text-dim")}>
              {details.join(", ")}
            </span>
          ) : null}
        </span>{" "}
        <span className="text-right">
          {netTotal < grossTotal ? (
            <s className={cn("block text-xs font-[450]", isOpen ? "text-text-secondary" : "text-text-dim")}>
              {formatPosCurrency(grossTotal)}
            </s>
          ) : null}{" "}
          {formatPosCurrency(netTotal)}
        </span>
      </button>
      {isOpen ? (
        <div className="flex items-center justify-between gap-3 pb-2 pl-2 pr-1">
          <Stepper
            value={keptQuantity}
            min={0}
            max={item.quantity}
            decreaseLabel={t("order:cart.decreaseAriaLabel", { productName })}
            increaseLabel={t("order:cart.increaseAriaLabel", { productName })}
            onDecrease={() => onQuantityChange(keptQuantity - 1)}
            onIncrease={() => onQuantityChange(keptQuantity + 1)}
          />
          <Button
            variant="ghost"
            size="icon"
            className="hover:text-danger"
            onClick={() => onQuantityChange(0)}
            aria-label={t("order:cart.removeAriaLabel", { productName })}
            title={t("order:cart.removeAriaLabel", { productName })}
          >
            <Trash2 className="size-[18px]" aria-hidden="true" />
          </Button>
        </div>
      ) : null}
    </li>
  );
}

function RemovedLine({ line, onRestore }: { line: ReopenedLine; onRestore: () => void }) {
  const { t } = useTranslation("shift");
  const restoreLabel = t("reopen.restoreItem", { productName: line.item.productName });

  return (
    <li className="grid min-h-12 grid-cols-[24px_minmax(0,1fr)_auto_auto] items-center gap-2 pl-2 font-medium text-text-dim">
      <span className="text-center font-semibold">{line.removedQuantity}</span>{" "}
      <span className="min-w-0 line-through [overflow-wrap:anywhere]">{line.item.productName}</span>{" "}
      <span>{formatSignedPosCurrency(line.difference)}</span>
      <Button variant="ghost" size="icon" aria-label={restoreLabel} title={restoreLabel} onClick={onRestore}>
        <Undo2 className="size-[18px]" aria-hidden="true" />
      </Button>
    </li>
  );
}
