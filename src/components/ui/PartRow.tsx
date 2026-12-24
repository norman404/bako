import { Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Stepper } from "@/components/ui/Stepper";
import { cn } from "@/lib/utils";

const MAX_QUANTITY = 99;

interface PartRowProps {
  leading: ReactNode;
  name: string;
  quantity: number | null;
  amount?: string;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
}

function PartRow({ leading, name, quantity, amount, onQuantityChange, onRemove }: PartRowProps) {
  const { t } = useTranslation("common");
  const isStacked = quantity !== null && amount !== undefined;

  return (
    <li
      className={cn(
        "grid min-h-14 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 gap-y-1 py-1.5",
        isStacked && "wide:grid-cols-[minmax(0,1fr)_auto_84px_auto]",
      )}
    >
      <span className="flex min-w-0 items-center gap-3">
        {leading}
        <span className="min-w-0 [overflow-wrap:anywhere]">{name}</span>
      </span>
      {quantity === null ? null : (
        <Stepper
          value={quantity}
          min={1}
          max={MAX_QUANTITY}
          decreaseLabel={t("decrease", { name })}
          increaseLabel={t("increase", { name })}
          onDecrease={() => onQuantityChange(quantity - 1)}
          onIncrease={() => onQuantityChange(quantity + 1)}
          className={cn(isStacked && "max-wide:col-start-1 max-wide:row-start-2 max-wide:ml-9 max-wide:justify-self-start")}
        />
      )}
      {amount ? (
        <span className={cn("text-right font-medium", isStacked && "max-wide:col-span-2 max-wide:col-start-2 max-wide:row-start-1")}>
          {amount}
        </span>
      ) : null}
      <Button
        variant="ghost"
        size="icon"
        aria-label={t("remove", { name })}
        onClick={onRemove}
        className={cn("-mr-3", isStacked ? "max-wide:col-start-3 max-wide:row-start-2" : "col-start-3")}
      >
        <Trash2 className="size-[18px]" aria-hidden="true" />
      </Button>
    </li>
  );
}

export { PartRow };
