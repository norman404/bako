import { useTranslation } from "react-i18next";

import { DialogTitle } from "@/components/ui/dialog";
import { HeadlineAmount } from "@/components/ui/HeadlineAmount";
import { SplitDialogAside } from "@/components/ui/SplitDialog";
import { formatPosCurrency } from "@/lib/currency";
import { CartDiscounts, getLinePricing, type CartItem, type CartPricing } from "@/modules/order";

interface CheckoutModalOrderSummaryProps {
  items: CartItem[];
  pricing: CartPricing;
}

function CheckoutModalOrderSummary({ items, pricing }: CheckoutModalOrderSummaryProps) {
  const { t } = useTranslation("checkout");

  return (
    <SplitDialogAside>
      <DialogTitle className="text-md">{t("modal.title")}</DialogTitle>
      <HeadlineAmount
        label={t("orderSummary.total")}
        value={formatPosCurrency(pricing.total)}
        className="mb-4 mt-5"
      />
      <ul className="scrollbar-thin -mx-1 min-h-0 overflow-y-auto overscroll-contain px-1 text-sm text-text-secondary">
        {items.map((item) => {
          const line = getLinePricing(pricing, item.lineId);
          return (
            <li key={item.lineId} className="grid grid-cols-[20px_minmax(0,1fr)_auto] gap-1.5 py-[7px]">
              <span>{item.quantity}</span>
              <span className="[overflow-wrap:anywhere]">
                {item.product.name}
                {line.promotionNames.length > 0 ? (
                  <span className="mt-0.5 block text-xs font-medium text-success">
                    {line.promotionNames.join(" · ")}{" "}
                    <span className="whitespace-nowrap">−{formatPosCurrency(line.discountAmount)}</span>
                  </span>
                ) : null}
              </span>
              <span className="text-right">
                {line.discountAmount > 0 ? (
                  <s className="block text-xs text-text-dim">{formatPosCurrency(line.grossTotal)}</s>
                ) : null}
                {formatPosCurrency(line.netTotal)}
              </span>
            </li>
          );
        })}
      </ul>
      <CartDiscounts pricing={pricing} className="mt-3 border-t border-border pt-3" />
    </SplitDialogAside>
  );
}

export { CheckoutModalOrderSummary };
