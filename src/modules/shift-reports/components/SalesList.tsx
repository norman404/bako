import { useState, type ReactNode } from "react";
import { ChefHat, ChevronDown, ChevronUp, Edit3, Package, Printer, Trash2, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { formatPosCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { ORDER_CHANNEL, type OrderChannel } from "@/modules/order";
import type { ShiftReportOrder, ShiftReportPayment } from "../shift";

function formatPaymentMethod(method: string, t: (key: string) => string, short = false): string {
  const normalized = method.trim().toLowerCase();
  if (normalized === "cash") return t("cashTotal");
  if (normalized === "card") return t("cardTotal");
  if (normalized === "platform") return short ? t("appPayment") : t("platformTotal");
  return method || t("paymentMethodOther");
}

function paymentLabels(payments: ShiftReportPayment[], t: (key: string) => string): string[] {
  const collected = payments.filter((payment) => payment.amount > 0);
  if (payments.length > 0 && collected.length === 0) return [];
  const labels = collected.map((payment) => formatPaymentMethod(payment.method, t, true));
  return [...new Set(labels)];
}

type PillTone = "neutral" | "channel" | "warning" | "danger";

const PILL_TONES: Record<PillTone, string> = {
  neutral: "border-transparent bg-surface-raised text-text-muted",
  channel: "border-primary/20 bg-primary/10 text-primary-strong",
  warning: "border-warning/30 bg-warning/10 text-warning",
  danger: "border-danger/30 bg-danger/10 text-danger",
};

function Pill({ tone = "neutral", className, children }: { tone?: PillTone; className?: string; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-sm border px-1.5 py-0.5 text-2xs font-semibold", PILL_TONES[tone], className)}>
      {children}
    </span>
  );
}

interface ActionCellProps {
  icon: LucideIcon;
  label: string;
  ariaLabel?: string;
  danger?: boolean;
  onClick: () => void;
}

function ActionCell({ icon: Icon, label, ariaLabel, danger = false, onClick }: ActionCellProps) {
  return (
    <Button
      variant="ghost"
      onClick={onClick}
      aria-label={ariaLabel ?? label}
      className={cn(
        "h-14 flex-col items-center justify-center gap-1.5 px-1 text-2xs font-semibold",
        danger && "text-danger hover:bg-danger/10 hover:text-danger",
      )}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      <span className="leading-none">{label}</span>
    </Button>
  );
}

interface SalesListProps {
  orders: ShiftReportOrder[];
  onReprintOrder?: (order: ShiftReportOrder) => void;
  onEditOrder?: (order: ShiftReportOrder) => void;
  onVoidOrder?: (order: ShiftReportOrder) => void;
  onReprintCommand?: (order: ShiftReportOrder) => void;
}

type SalesFilter = "all" | "pending" | "voided" | OrderChannel;

function SalesList({ orders, onReprintOrder, onEditOrder, onVoidOrder, onReprintCommand }: SalesListProps) {
  const { t, i18n } = useTranslation("shift");
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [filter, setFilter] = useState<SalesFilter>("all");

  if (orders.length === 0) {
    return (
      <div className="rounded-card border border-border bg-surface-sunken p-6 text-center">
        <p className="text-sm text-text-muted">{t("emptySalesList")}</p>
      </div>
    );
  }

  const countBy = (predicate: (order: ShiftReportOrder) => boolean) => orders.filter(predicate).length;
  const filters: { value: SalesFilter; label: string; count: number }[] = [
    { value: "all", label: t("filterAll"), count: orders.length },
    { value: ORDER_CHANNEL.LOCAL, label: t("localSales"), count: countBy((order) => order.channel === ORDER_CHANNEL.LOCAL) },
    { value: ORDER_CHANNEL.UBER, label: "Uber Eats", count: countBy((order) => order.channel === ORDER_CHANNEL.UBER) },
    { value: ORDER_CHANNEL.DIDI, label: "DiDi", count: countBy((order) => order.channel === ORDER_CHANNEL.DIDI) },
    { value: "pending", label: t("filterPending"), count: countBy((order) => order.isPending) },
    { value: "voided", label: t("filterVoided"), count: countBy((order) => order.isVoided) },
  ];

  const visibleOrders = orders.filter((order) => {
    if (filter === "all") return true;
    if (filter === "pending") return order.isPending;
    if (filter === "voided") return order.isVoided;
    return order.channel === filter;
  });

  const confirmedOrders = orders.filter((order) => !order.isPending && !order.isVoided);
  const confirmedTotal = confirmedOrders.reduce((sum, order) => sum + order.total, 0);

  return (
    <div className="min-w-0 overflow-hidden rounded-card border border-border bg-surface-sunken">
      <div className="border-b border-border bg-surface-raised/40 px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 eyebrow">
            <Package className="h-3.5 w-3.5 text-primary" />
            {t("salesList")}
          </h3>
          <span className="shrink-0 text-2xs font-semibold text-text-dim">
            {t("salesCount", { count: orders.length })}
          </span>
        </div>
        {orders.length > 1 ? (
          <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label={t("salesList")}>
            {filters.map(({ value, label, count }) => {
              const isActive = filter === value;
              return (
                <Button
                  key={value}
                  variant="ghost"
                  size="small"
                  onClick={() => setFilter(value)}
                  aria-pressed={isActive}
                  className={cn(
                    "gap-1",
                    isActive && "bg-border-strong text-text hover:bg-border-strong",
                  )}
                >
                  {label}
                  <span className="opacity-70">{count}</span>
                </Button>
              );
            })}
          </div>
        ) : null}
      </div>

      <div className="grid min-w-0 divide-y divide-border">
        {visibleOrders.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-sm text-text-muted">{t("emptyFilteredSales")}</p>
            <Button
              variant="ghost"
              size="small"
              onClick={() => setFilter("all")}
              className="mt-2 rounded-card text-primary-strong hover:bg-primary/10 hover:text-primary-strong"
            >
              {t("filterAll")}
            </Button>
          </div>
        ) : (
          visibleOrders.map((order) => {
            const isExpanded = expandedOrderId === order.orderId;
            const isDelivery = order.channel !== ORDER_CHANNEL.LOCAL;
            const showReceipt = Boolean(onReprintOrder && !order.isPending && !order.isVoided);
            const showEdit = Boolean(onEditOrder && !isDelivery && !order.isVoided);
            const showVoid = Boolean(onVoidOrder && order.canModify && !order.isVoided);
            const showCommand = Boolean(onReprintCommand && (order.canModify || !order.isPending) && !order.isVoided);
            const showActions = showReceipt || showEdit || showVoid || showCommand;
            const detailId = `shift-order-detail-${order.orderId}`;
            const labels = paymentLabels(order.payments, t);
            return (
              <div
                key={order.orderId}
                data-testid={`shift-report-order-${order.orderId}`}
                className={cn("min-w-0 border-l-2 bg-surface-sunken", isExpanded ? "border-l-primary" : "border-l-transparent")}
              >
                <Button
                  variant="ghost"
                  size="medium"
                  onClick={() => setExpandedOrderId(isExpanded ? null : order.orderId)}
                  aria-expanded={isExpanded}
                  aria-controls={isExpanded ? detailId : undefined}
                  className={cn(
                    "grid h-auto min-h-12 w-full min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center justify-normal gap-x-3 gap-y-1 whitespace-normal rounded-none px-3.5 py-2.5 text-left font-normal",
                    isExpanded ? "bg-surface-raised/40 hover:bg-surface-raised/40" : "hover:bg-surface-raised/30",
                    order.isVoided && "opacity-60",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 rounded-sm border border-border px-2 py-0.5 text-xs font-semibold text-primary-strong">
                      #{order.ticketNumber}
                    </span>
                    {order.orderName ? (
                      <span className={cn("truncate text-sm font-medium text-text", order.isVoided && "line-through")}>
                        {order.orderName}
                      </span>
                    ) : null}
                    {isDelivery ? (
                      <Pill tone="channel" className="shrink-0">
                        {order.channel === ORDER_CHANNEL.DIDI ? "DiDi" : "Uber Eats"}
                      </Pill>
                    ) : null}
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className={cn(" whitespace-nowrap text-sm font-semibold", order.isVoided ? "text-text-muted line-through" : "text-text")}>
                      {order.isPending ? "—" : formatPosCurrency(order.total)}
                    </span>
                    {isExpanded ? <ChevronUp className="h-4 w-4 text-text-dim" /> : <ChevronDown className="h-4 w-4 text-text-dim" />}
                  </span>
                  <span className="col-span-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs font-normal text-text-muted">
                    <span className="text-text-dim">
                      <time dateTime={order.createdAt.toISOString()}>
                        {order.createdAt.toLocaleTimeString(i18n.language, { hour: "2-digit", minute: "2-digit", hour12: false })}
                      </time>
                    </span>
                    <span className="text-text-dim">·</span>
                    <span>
                      {order.itemCount} {t("itemCount")}
                    </span>
                    {labels.map((label) => (
                      <Pill key={label}>{label}</Pill>
                    ))}
                    {order.isPending ? <Pill tone="warning">{t("order:delivery.pending")}</Pill> : null}
                    {order.isVoided ? <Pill tone="danger">{t("orderVoidedBadge")}</Pill> : null}
                  </span>
                </Button>

                {isExpanded ? (
                  <div id={detailId} className="border-t border-border bg-surface-raised/30 px-3.5 py-3">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-2xs text-text-dim">
                      <time dateTime={order.createdAt.toISOString()}>
                        {order.createdAt.toLocaleString(i18n.language, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })}
                      </time>
                      {order.deliveryReference ? (
                        <>
                          <span>·</span>
                          <span className="break-all">{order.deliveryReference}</span>
                        </>
                      ) : null}
                    </div>
                    <div className="mt-3 grid gap-2">
                      {order.payments.filter((payment) => payment.amount > 0).map((payment, index) => (
                        <div key={`${order.orderId}-payment-${index}`} className="flex items-center justify-between gap-3 text-sm">
                          <span className="text-text-muted">{formatPaymentMethod(payment.method, t)}</span>
                          <span className="shrink-0 text-text">{formatPosCurrency(payment.amount)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 grid gap-2 border-t border-border pt-3">
                      {order.items.map((item, index) => (
                        <div key={`${order.orderId}-item-${index}`} className="flex items-center justify-between gap-3 text-sm">
                          <span className="min-w-0 break-words text-text">
                            {item.productName}
                            <span className="ml-1 text-text-muted">× {item.quantity}</span>
                          </span>
                          {!isDelivery ? (
                            <span className="shrink-0 text-right text-text-muted">
                              {formatPosCurrency(item.unitPrice)}
                              {item.discountAmount > 0 ? (
                                <span className="block text-2xs text-success">
                                  {t("promotions.discountLine")} −{formatPosCurrency(item.discountAmount)}
                                </span>
                              ) : null}
                            </span>
                          ) : null}
                        </div>
                      ))}
                    </div>
                    {showActions ? (
                      <div
                        role="group"
                        aria-label={t("orderActions")}
                        className="mt-3 grid auto-cols-fr grid-flow-col divide-x divide-border overflow-hidden rounded-card border border-border bg-surface-sunken/60"
                      >
                        {showReceipt ? (
                          <ActionCell
                            icon={Printer}
                            label={t("reprintOrder")}
                            onClick={() => onReprintOrder?.(order)}
                          />
                        ) : null}
                        {showEdit ? (
                          <ActionCell
                            icon={Edit3}
                            label={t("editOrder")}
                            onClick={() => onEditOrder?.(order)}
                          />
                        ) : null}
                        {showCommand ? (
                          <ActionCell
                            icon={ChefHat}
                            label={t("reprintCommandShort")}
                            ariaLabel={t("reprintCommand")}
                            onClick={() => onReprintCommand?.(order)}
                          />
                        ) : null}
                        {showVoid ? (
                          <ActionCell
                            icon={Trash2}
                            label={t("voidOrderShort")}
                            ariaLabel={t("voidOrder")}
                            danger
                            onClick={() => onVoidOrder?.(order)}
                          />
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-border bg-surface-raised/40 px-4 py-2.5">
        <span className="text-xs text-text-muted">{t("confirmedSalesSummary", { count: confirmedOrders.length })}</span>
        <span className="shrink-0 text-sm font-semibold text-text">{formatPosCurrency(confirmedTotal)}</span>
      </div>
    </div>
  );
}

export { SalesList };
