import { Trash2 } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Stepper } from "@/components/ui/Stepper";
import { formatPosCurrency } from "@/lib/currency";
import { useMountEffect } from "@/lib/use-mount-effect";
import { cn } from "@/lib/utils";
import { formatRepeatedModifierLabel, groupRepeatedModifiers, type SelectedModifier } from "@/modules/menu";
import type { CartItem } from "./cart-operations";
import type { CartLinePricing } from "./cart-pricing";

interface CartLineProps {
  item: CartItem;
  pricing: CartLinePricing;
  isOpen: boolean;
  showModifiers: boolean;
  onToggle: () => void;
  onIncrease: () => void;
  onDecrease: () => void;
  onRemove: () => void;
}

function CartLine({
  item,
  pricing,
  isOpen,
  showModifiers,
  onToggle,
  onIncrease,
  onDecrease,
  onRemove,
}: CartLineProps) {
  const { t } = useTranslation("order");
  const productName = item.product.name;
  const unitPrice = item.quantity > 0 ? pricing.grossTotal / item.quantity : 0;
  const hasModifiers = showModifiers && item.selectedModifiers.length > 0;
  const hasDiscount = pricing.discountAmount > 0;
  const hasDetails = hasModifiers || item.composite !== undefined || pricing.promotionNames.length > 0;

  return (
    <li className={cn("rounded-xl transition-colors duration-200", isOpen && "my-0.5 bg-fill")}>
      {isOpen ? <ScrollLineIntoView key={item.quantity} /> : null}
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggle}
        className={cn(
          "grid min-h-12 w-full cursor-pointer grid-cols-[24px_minmax(0,1fr)_auto] gap-2 rounded-xl pl-2 pr-2.5 text-left transition-colors duration-150",
          hasDetails ? "items-start pb-3 pt-3.5" : "items-center",
          isOpen ? "font-semibold" : "font-medium hover:bg-hover",
        )}
      >
        <span className={cn("text-center font-semibold", isOpen ? "text-text" : "text-text-dim")}>{item.quantity}</span>{" "}
        <span className="min-w-0 [overflow-wrap:anywhere]">
          {productName}{" "}
          {hasModifiers ? <ModifierSummary modifiers={item.selectedModifiers} isOpen={isOpen} /> : null}
          {item.composite ? (
            <span className={cn("mt-1 block text-xs font-[450]", isOpen ? "text-text-secondary" : "text-text-dim")}>
              {item.composite.components
                .map((component) => {
                  const units = component.quantity * item.quantity;
                  return units > 1 ? `${component.product.name} ×${units}` : component.product.name;
                })
                .join(", ")}
            </span>
          ) : null}
          {pricing.promotionNames.length > 0 ? (
            <span className="mt-1 block text-xs font-medium text-success">
              {pricing.promotionNames.join(" · ")}{" "}
              <span className="whitespace-nowrap">−{formatPosCurrency(pricing.discountAmount)}</span>
            </span>
          ) : null}
        </span>{" "}
        <span className="text-right">
          {hasDiscount ? (
            <s className={cn("block text-xs font-[450]", isOpen ? "text-text-secondary" : "text-text-dim")}>
              {formatPosCurrency(pricing.grossTotal)}
            </s>
          ) : null}{" "}
          {formatPosCurrency(pricing.netTotal)}
        </span>
      </button>

      {isOpen ? (
        <div className="flex items-center gap-3 pb-2 pl-2 pr-1">
          <Stepper
            value={item.quantity}
            decreaseLabel={t("cart.decreaseAriaLabel", { productName })}
            increaseLabel={t("cart.increaseAriaLabel", { productName })}
            onDecrease={onDecrease}
            onIncrease={onIncrease}
          />
          <span className="flex-1 text-xs text-text-secondary">
            {t("cart.unitPrice", { amount: formatPosCurrency(unitPrice) })}
          </span>
          <Button
            variant="ghost"
            size="icon"
            onClick={onRemove}
            className="hover:text-danger"
            aria-label={t("cart.removeAriaLabel", { productName })}
            title={t("cart.removeAriaLabel", { productName })}
          >
            <Trash2 className="size-[18px]" aria-hidden="true" />
          </Button>
        </div>
      ) : null}
    </li>
  );
}

function ScrollLineIntoView() {
  const markerRef = useRef<HTMLSpanElement>(null);

  useMountEffect(() => {
    markerRef.current?.closest("li")?.scrollIntoView({ block: "nearest" });
  });

  return <span ref={markerRef} hidden />;
}

interface ModifierSummaryProps {
  modifiers: SelectedModifier[];
  isOpen: boolean;
}

function ModifierSummary({ modifiers, isOpen }: ModifierSummaryProps) {
  const labelsByGroup = new Map<string, string[]>();
  for (const entry of groupRepeatedModifiers(modifiers)) {
    const groupName = entry.modifier.groupName ?? "";
    labelsByGroup.set(groupName, [...(labelsByGroup.get(groupName) ?? []), formatRepeatedModifierLabel(entry)]);
  }

  return (
    <span
      data-testid="cart-item-modifiers"
      className={cn(
        "mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-xs font-[450]",
        isOpen ? "text-text-secondary" : "text-text-dim",
      )}
    >
      {[...labelsByGroup].map(([groupName, labels]) => (
        <span key={groupName}>
          {groupName ? `${groupName}: ` : null}
          <span className={cn("font-medium", isOpen ? "text-text" : "text-text-secondary")}>{labels.join(", ")}</span>{" "}
        </span>
      ))}
    </span>
  );
}

export { CartLine };
