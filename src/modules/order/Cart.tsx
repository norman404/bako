import { LoaderCircle, Printer, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { InlineField } from "@/components/ui/InlineField";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { formatPosCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { useFeatureFlagsStore } from "@/modules/feature-flags";
import type { CartItem } from "./cart-operations";
import { getLinePricing, type CartPricing } from "./cart-pricing";
import { CartLine } from "./CartLine";
import { DELIVERY_REFERENCE_MAX_LENGTH, ORDER_CHANNEL, isOrderChannel, type OrderChannel } from "./order-channel";
import { ORDER_NAME_MAX_LENGTH } from "./order-name";

interface CartProps {
  items: CartItem[];
  pricing: CartPricing;
  activeLineId: string | null;
  orderName: string;
  channel: OrderChannel;
  deliveryReference: string;
  isSubmitting?: boolean;
  onChannelChange: (channel: OrderChannel) => void;
  onDeliveryReferenceChange: (reference: string) => void;
  onOrderNameChange: (orderName: string) => void;
  onToggleLine: (lineId: string) => void;
  onIncreaseQuantity: (lineId: string) => void;
  onDecreaseQuantity: (lineId: string) => void;
  onRemoveItem: (lineId: string) => void;
  onClearCart: () => void;
  onCheckout: () => void;
}

function Cart({
  items,
  pricing,
  activeLineId,
  orderName,
  channel,
  deliveryReference,
  isSubmitting = false,
  onChannelChange,
  onDeliveryReferenceChange,
  onOrderNameChange,
  onToggleLine,
  onIncreaseQuantity,
  onDecreaseQuantity,
  onRemoveItem,
  onClearCart,
  onCheckout,
}: CartProps) {
  const { t } = useTranslation(["order", "promotions"]);
  const showModifiers = useFeatureFlagsStore((state) => state.flags.modifier_groups_enabled ?? false);
  const isEmpty = items.length === 0;
  const isDelivery = channel !== ORDER_CHANNEL.LOCAL;
  const activeItem = items.find((item) => item.lineId === activeLineId);

  return (
    <aside aria-label={t("cart.title")} className="flex min-h-0 min-w-0 flex-col bg-surface-raised">
      <p role="status" className="sr-only">
        {activeItem ? `${activeItem.quantity} ${activeItem.product.name}` : ""}
      </p>
      <fieldset disabled={isSubmitting} aria-busy={isSubmitting} className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className={cn("grid shrink-0 gap-2.5 px-3 pb-2.5 wide:px-4 wide:pb-3", isSubmitting && "opacity-50")}>
          <div className="-mb-2.5 flex h-17 items-center justify-between gap-3 short:h-15" data-tauri-drag-region>
            <h2 className="pointer-events-none text-md font-semibold tracking-[-0.008em]">{t("cart.title")}</h2>
            {isEmpty ? null : (
              <Button variant="ghost" size="medium" onClick={onClearCart} className="-mr-2 px-2 hover:text-danger">
                <Trash2 className="size-[18px]" aria-hidden="true" />
                {t("cart.clearButton")}
              </Button>
            )}
          </div>
          <SegmentedControl
            ariaLabel={t("delivery.origin")}
            options={Object.values(ORDER_CHANNEL).map((value) => ({ value, label: t(`channels.${value}`) }))}
            activeValue={channel}
            onSelect={(value) => {
              if (isOrderChannel(value)) onChannelChange(value);
            }}
          />
          <div className={cn("grid gap-2.5", isDelivery && "wide:grid-cols-2")}>
            {isDelivery ? (
              <InlineField
                label={t("delivery.referenceShort")}
                value={deliveryReference}
                maxLength={DELIVERY_REFERENCE_MAX_LENGTH}
                autoComplete="off"
                placeholder={t("cart.orderNamePlaceholder")}
                onChange={(event) => onDeliveryReferenceChange(event.currentTarget.value)}
              />
            ) : null}
            <InlineField
              label={t(isDelivery ? "cart.orderNameShortLabel" : "cart.orderNameLabel")}
              value={orderName}
              maxLength={ORDER_NAME_MAX_LENGTH}
              autoComplete="off"
              placeholder={t("cart.orderNamePlaceholder")}
              onChange={(event) => onOrderNameChange(event.currentTarget.value)}
            />
          </div>
        </header>

        <div
          className={cn(
            "scrollbar-thin min-h-0 flex-1 scroll-py-1 overflow-y-auto overscroll-contain px-2 py-1",
            isSubmitting && "opacity-50",
          )}
        >
          {isEmpty ? (
            <EmptyState className="grid h-full place-content-center">{t("cart.emptyTitle")}</EmptyState>
          ) : (
            <ul className="grid gap-0.5">
              {items.map((item) => (
                <CartLine
                  key={item.lineId}
                  item={item}
                  pricing={getLinePricing(pricing, item.lineId)}
                  isOpen={item.lineId === activeLineId}
                  showModifiers={showModifiers}
                  onToggle={() => onToggleLine(item.lineId)}
                  onIncrease={() => onIncreaseQuantity(item.lineId)}
                  onDecrease={() => onDecreaseQuantity(item.lineId)}
                  onRemove={() => onRemoveItem(item.lineId)}
                />
              ))}
            </ul>
          )}
        </div>

        {isEmpty ? null : (
          <footer className="shrink-0 px-3 pb-3 pt-2.5 wide:px-4 wide:pb-4 wide:pt-3.5">
            <CartDiscounts pricing={pricing} className="mb-2.5" />
            <div className="mb-3.5 flex items-center justify-between gap-3 short:mb-2.5">
              <div className="min-w-0">
                <p className="font-semibold leading-tight">
                  {t(isDelivery ? "delivery.catalogReference" : "cart.totalLabel")}
                </p>
                <p className="text-xs text-text-dim">
                  {t("cart.itemsCount", { count: pricing.itemsCount })}
                  {isDelivery ? (
                    <>
                      , <span className="whitespace-nowrap">{t("delivery.notCharged")}</span>
                    </>
                  ) : null}
                </p>
              </div>
              <p className="shrink-0 text-display font-[640] leading-none tracking-[-0.03em] short:text-[30px]">
                {formatPosCurrency(pricing.total)}
              </p>
            </div>
            <Button variant="cta" size="large" onClick={onCheckout} className="w-full">
              {isSubmitting ? (
                <LoaderCircle className="size-[18px] animate-spin" aria-hidden="true" />
              ) : isDelivery ? (
                <Printer className="size-[18px]" aria-hidden="true" />
              ) : null}
              {isSubmitting ? t("delivery.saving") : t(isDelivery ? "delivery.saveAndPrint" : "cart.payButton")}
            </Button>
          </footer>
        )}
      </fieldset>
    </aside>
  );
}

interface CartDiscountsProps {
  pricing: CartPricing;
  className?: string;
}

function CartDiscounts({ pricing, className }: CartDiscountsProps) {
  const { t } = useTranslation("promotions");

  if (pricing.discountTotal <= 0) return null;

  return (
    <dl className={cn("grid gap-1 text-sm text-text-secondary", className)}>
      <div className="flex justify-between gap-3">
        <dt>{t("cart.subtotal")}</dt>
        <dd>{formatPosCurrency(pricing.subtotal)}</dd>
      </div>
      <div className="flex justify-between gap-3 text-success">
        <dt>{t("cart.discounts")}</dt>
        <dd>−{formatPosCurrency(pricing.discountTotal)}</dd>
      </div>
    </dl>
  );
}

export { Cart, CartDiscounts };
