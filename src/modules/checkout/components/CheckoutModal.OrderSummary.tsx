import { useTranslation } from "react-i18next";

import { DialogTitle } from "@/components/ui/dialog";
import { formatPosCurrency } from "@/lib/currency";
import { CartDiscounts, getLinePricing, type CartItem, type CartPricing } from "@/modules/order";

interface CheckoutModalOrderSummaryProps {
  items: CartItem[];
  pricing: CartPricing;
}

function CheckoutModalOrderSummary({ items, pricing }: CheckoutModalOrderSummaryProps) {
  const { t } = useTranslation("checkout");

  return (
    <section className="flex min-h-0 flex-col bg-pane px-5 py-6">
      <DialogTitle className="text-md">{t("modal.title")}</DialogTitle>
      <p className="mb-4 mt-5 grid gap-1">
        <span className="text-text-secondary">{t("orderSummary.total")}</span>
        <span className="text-display-lg font-[640] leading-none tracking-[-0.035em]">
          {formatPosCurrency(pricing.total)}
        </span>
      </p>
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
    </section>
  );
}

export { CheckoutModalOrderSummary };
