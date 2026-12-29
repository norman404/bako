import { useTranslation } from "react-i18next";

import { formatPosCurrency, formatSignedPosCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { formatOrderMoment } from "../lib/shift-dates";
import type { OrderChange, OrderChangeItem } from "../order-changes";

interface OrderHistoryProps {
  soldAt: Date;
  changes: OrderChange[];
  className?: string;
}

export function OrderHistory({ soldAt, changes, className }: OrderHistoryProps) {
  const { t, i18n } = useTranslation("shift");
  if (changes.length === 0) return null;

  return (
    <section className={cn("border-t border-border-strong pt-4", className)}>
      <h4 className="font-semibold">{t("history.title")}</h4>
      <ol className="mt-3 grid gap-3.5">
        <li className="grid grid-cols-[44px_minmax(0,1fr)_auto] gap-x-3">
          <time dateTime={soldAt.toISOString()} className="text-text-dim">
            {formatOrderMoment(soldAt, soldAt, i18n.language)}
          </time>{" "}
          <span>{t("history.sale")}</span>{" "}
          <span className="text-right font-medium">{formatPosCurrency(changes[0].totalBefore)}</span>
        </li>
        {changes.map((change) => (
          <li key={change.id} className="grid grid-cols-[44px_minmax(0,1fr)_auto] gap-x-3">
            <time dateTime={change.createdAt.toISOString()} className="text-text-dim">
              {formatOrderMoment(change.createdAt, soldAt, i18n.language)}
            </time>{" "}
            <ChangeDescription change={change} />{" "}
            <span className="text-right font-medium">
              {formatSignedPosCurrency(change.totalAfter - change.totalBefore)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function ChangeDescription({ change }: { change: OrderChange }) {
  const { t } = useTranslation("shift");
  const describeItem = ({ name, modifiers }: OrderChangeItem) =>
    modifiers.length > 0 ? `${name} (${modifiers.join(", ")})` : name;
  const items = [
    ...change.addedItems.map((item) => t("history.added", { count: item.quantity, name: describeItem(item) })),
    ...change.removedItems.map((item) => t("history.removed", { count: item.quantity, name: describeItem(item) })),
  ];
  const movements = [
    { label: t("cashTotal"), amount: change.cashChange },
    { label: t("cardTotal"), amount: change.cardChange },
  ].filter((movement) => movement.amount !== 0);
  const details = movements.map(({ label, amount }) =>
    movements.length > 1 ? `${label} ${formatSignedPosCurrency(amount)}` : label,
  );

  return (
    <div className="grid min-w-0 gap-0.5 [overflow-wrap:anywhere]">
      {(items.length > 0 ? items : [t("history.paymentChanged")]).map((item, index) => (
        <p key={index}>{item}</p>
      ))}
      {details.length > 0 ? <p className="text-sm text-text-secondary">{details.join(", ")}</p> : null}
      {change.reason ? <p className="text-sm text-text-secondary">{change.reason}</p> : null}
    </div>
  );
}
