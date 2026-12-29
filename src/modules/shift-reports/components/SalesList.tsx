import { Ban, ChevronDown, ChevronUp, Pencil, Printer, ReceiptText, SearchX, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { AmountList, AmountRow } from "@/components/ui/AmountList";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PaneMessage } from "@/components/ui/PaneMessage";
import { formatPosCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { ORDER_CHANNEL } from "@/modules/order";
import { useSettingsStore } from "@/modules/settings";

import {
  countSales,
  getSaleActions,
  matchesSalesFilter,
  MIXED_PAYMENT,
  SALE_ACTION,
  SALES_FILTER,
  saleLineTotal,
  summarizeConfirmedSales,
  summarizePayment,
  type SaleAction,
  type SalesFilter,
} from "../lib/sales-list";
import { formatOrderMoment } from "../lib/shift-dates";
import { sortShiftList } from "../list-order";
import type { ShiftReportOrder } from "../shift";
import { OrderHistory } from "./OrderHistory";

const FILTERS: { value: SalesFilter; labelKey: string }[] = [
  { value: SALES_FILTER.ALL, labelKey: "filterAll" },
  { value: SALES_FILTER.LOCAL, labelKey: "order:channels.local" },
  { value: SALES_FILTER.UBER, labelKey: "order:channels.uber" },
  { value: SALES_FILTER.DIDI, labelKey: "order:channels.didi" },
  { value: SALES_FILTER.PENDING, labelKey: "filterPending" },
  { value: SALES_FILTER.VOIDED, labelKey: "filterVoided" },
];

const PAYMENT_LABELS: Record<string, string> = {
  cash: "cashTotal",
  card: "cardTotal",
  platform: "platformTotal",
  [MIXED_PAYMENT]: "mixedPayment",
};

type SaleActionHandler = (action: SaleAction, order: ShiftReportOrder) => void;

interface SalesListProps {
  orders: ShiftReportOrder[];
  onAction?: SaleActionHandler;
}

export function SalesList({ orders, onAction }: SalesListProps) {
  const { t } = useTranslation(["shift", "order"]);
  const shiftListOrder = useSettingsStore((state) => state.shiftListOrder);
  const [filter, setFilter] = useState<SalesFilter>(SALES_FILTER.ALL);
  const [openOrderId, setOpenOrderId] = useState<string | null>(null);

  if (orders.length === 0) return <PaneMessage icon={ReceiptText} message={t("emptySalesList")} />;

  const visibleOrders = sortShiftList(orders, (order) => order.createdAt, shiftListOrder).filter((order) =>
    matchesSalesFilter(order, filter),
  );

  return (
    <div className="@container grid min-w-0 content-start gap-3">
      {orders.length > 1 ? (
        <div
          role="group"
          aria-label={t("salesFilterLabel")}
          className="grid grid-cols-3 gap-0.5 rounded-xl bg-pane p-[3px] @2xl:grid-cols-[repeat(6,auto)]"
        >
          {FILTERS.map(({ value, labelKey }) => (
            <button
              key={value}
              type="button"
              aria-pressed={value === filter}
              onClick={() => setFilter(value)}
              className={cn(
                "flex h-11 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-1.5 text-base transition-colors duration-150",
                value === filter
                  ? "border-input bg-border-strong font-semibold text-text"
                  : "border-transparent font-medium text-text-secondary hover:bg-hover hover:text-text",
              )}
            >
              {t(labelKey)} <span className="text-sm font-normal text-text-secondary">{countSales(orders, value)}</span>
            </button>
          ))}
        </div>
      ) : null}
      {visibleOrders.length > 0 ? (
        <ul className="grid min-w-0 gap-0.5 @xl:-mx-3">
          {visibleOrders.map((order) => (
            <SaleRow
              key={order.orderId}
              order={order}
              isOpen={order.orderId === openOrderId}
              onToggle={() => setOpenOrderId((current) => (current === order.orderId ? null : order.orderId))}
              onAction={onAction}
            />
          ))}
        </ul>
      ) : (
        <PaneMessage icon={SearchX} message={t("emptyFilteredSales")}>
          <Button variant="secondary" size="medium" onClick={() => setFilter(SALES_FILTER.ALL)}>
            {t("showAllSales")}
          </Button>
        </PaneMessage>
      )}
    </div>
  );
}

export function SalesTotal({ orders }: { orders: ShiftReportOrder[] }) {
  const { t } = useTranslation("shift");
  const { count, total } = summarizeConfirmedSales(orders);

  return (
    <p className="flex items-baseline justify-between gap-3">
      <span className="text-text-secondary">{t("confirmedSalesSummary", { count })}</span>{" "}
      <span className="text-lg font-[640]">{formatPosCurrency(total)}</span>
    </p>
  );
}

function usePaymentLabel() {
  const { t } = useTranslation("shift");
  return (method: string) => {
    const labelKey = PAYMENT_LABELS[method.trim().toLowerCase()];
    return labelKey ? t(labelKey) : method || t("paymentMethodOther");
  };
}

interface SaleRowProps {
  order: ShiftReportOrder;
  isOpen: boolean;
  onToggle: () => void;
  onAction?: SaleActionHandler;
}

function SaleRow({ order, isOpen, onToggle, onAction }: SaleRowProps) {
  const { t, i18n } = useTranslation(["shift", "order"]);
  const labelPayment = usePaymentLabel();
  const isDelivery = order.channel !== ORDER_CHANNEL.LOCAL;
  const channel = t(`order:channels.${order.channel}`);
  const payment = summarizePayment(order.payments);
  const detailId = `shift-sale-${order.orderId}`;
  const Chevron = isOpen ? ChevronUp : ChevronDown;

  return (
    <li className={cn("min-w-0 rounded-lg transition-colors duration-150", isOpen ? "bg-fill" : "hover:bg-hover")}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={isOpen ? detailId : undefined}
        onClick={onToggle}
        className={cn(
          "grid min-h-12 w-full cursor-pointer grid-cols-[40px_auto_minmax(0,1fr)_auto_18px] items-center gap-x-2.5 rounded-lg px-2.5 py-1.5 text-left text-text-secondary",
          "@xl:grid-cols-[44px_44px_minmax(0,1fr)_92px_minmax(64px,auto)_92px_18px] @xl:gap-x-3 @xl:px-3",
          "@2xl:grid-cols-[44px_44px_minmax(0,1fr)_92px_112px_92px_18px]",
        )}
      >
        <span className="font-semibold text-text">#{order.ticketNumber}</span>{" "}
        <span className="whitespace-nowrap">{formatOrderMoment(order.createdAt, order.createdAt, i18n.language)}</span>{" "}
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <span className={cn("[overflow-wrap:anywhere]", order.isVoided && "line-through")}>
            {order.orderName || channel}
          </span>{" "}
          {isDelivery && order.orderName ? <span className="text-sm text-text-dim">{channel}</span> : null}{" "}
          {order.isPending ? <Badge variant="warning">{t("order:delivery.pending")}</Badge> : null}{" "}
          {order.isVoided ? <Badge variant="destructive">{t("orderVoidedBadge")}</Badge> : null}{" "}
          {order.changes.length > 0 ? <Badge variant="outline">{t("history.modified")}</Badge> : null}
        </span>{" "}
        <span className="hidden text-right @xl:block">{t("productCount", { count: order.itemCount })}</span>{" "}
        <span className="hidden @xl:block">{payment ? labelPayment(payment) : null}</span>{" "}
        <span className={cn("text-right font-semibold", order.isVoided ? "text-text-dim line-through" : "text-text")}>
          {order.isPending ? "—" : formatPosCurrency(order.total)}
        </span>
        <Chevron className="size-[18px] text-text-dim" aria-hidden="true" />
      </button>
      {isOpen ? <SaleDetail id={detailId} order={order} onAction={onAction} /> : null}
    </li>
  );
}

const ACTIONS: Record<SaleAction, { icon: LucideIcon; labelKey: string; shortLabelKey: string }> = {
  [SALE_ACTION.RECEIPT]: { icon: Printer, labelKey: "reprintOrder", shortLabelKey: "reprintOrderShort" },
  [SALE_ACTION.COMMAND]: { icon: Printer, labelKey: "reprintCommand", shortLabelKey: "reprintCommandShort" },
  [SALE_ACTION.EDIT]: { icon: Pencil, labelKey: "editOrder", shortLabelKey: "editOrder" },
  [SALE_ACTION.VOID]: { icon: Ban, labelKey: "voidOrder", shortLabelKey: "voidOrderShort" },
};

interface SaleDetailProps {
  id: string;
  order: ShiftReportOrder;
  onAction?: SaleActionHandler;
}

function SaleDetail({ id, order, onAction }: SaleDetailProps) {
  const { t } = useTranslation(["shift", "order"]);
  const labelPayment = usePaymentLabel();
  const isDelivery = order.channel !== ORDER_CHANNEL.LOCAL;
  const payments = order.payments.filter((payment) => payment.amount > 0);
  const actions = onAction ? getSaleActions(order) : [];

  return (
    <div id={id} className="grid gap-3 px-2.5 pb-3 pt-1 @xl:px-3">
      <div className="grid gap-3 pr-7">
        <ul className="grid gap-2">
          {order.items.map((item, index) => (
            <li key={index} className="grid grid-cols-[40px_minmax(0,1fr)_auto] gap-x-2.5 @xl:grid-cols-[44px_minmax(0,1fr)_auto] @xl:gap-x-3">
              <span className="font-semibold text-text-muted">{item.quantity}</span>{" "}
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {item.productName}{" "}
                {item.discountAmount > 0 && !isDelivery ? (
                  <span className="block text-sm text-success">
                    {t("promotions.discountLine")} −{formatPosCurrency(item.discountAmount)}
                  </span>
                ) : null}
              </span>{" "}
              {isDelivery ? null : <span className="text-right">{formatPosCurrency(saleLineTotal(item))}</span>}
            </li>
          ))}
        </ul>
        {payments.length > 0 || order.deliveryReference ? (
          <AmountList className="ml-[50px] gap-2 border-t border-border-strong pt-2.5 @xl:ml-14">
            {payments.map((payment, index) => (
              <AmountRow key={index} label={labelPayment(payment.method)} value={formatPosCurrency(payment.amount)} />
            ))}
            {order.deliveryReference ? (
              <AmountRow label={t("order:delivery.referenceShort")} value={order.deliveryReference} />
            ) : null}
          </AmountList>
        ) : null}
        <OrderHistory soldAt={order.createdAt} changes={order.changes} />
      </div>
      {onAction && actions.length > 0 ? (
        <div role="group" aria-label={t("orderActions")} className="grid grid-cols-2 gap-2 @xl:flex">
          {actions.map((action) => {
            const { icon: Icon, labelKey, shortLabelKey } = ACTIONS[action];
            const isVoid = action === SALE_ACTION.VOID;
            return (
              <Button
                key={action}
                variant={isVoid ? "danger-ghost" : "secondary"}
                size="medium"
                aria-label={t(labelKey)}
                onClick={() => onAction(action, order)}
                className={cn("gap-2 px-3", isVoid ? "@xl:ml-auto" : "bg-border-strong hover:bg-input")}
              >
                <Icon className="size-[18px]" aria-hidden="true" />
                {isVoid ? (
                  t(shortLabelKey)
                ) : (
                  <>
                    <span className="@2xl:hidden">{t(shortLabelKey)}</span>
                    <span className="hidden @2xl:inline">{t(labelKey)}</span>
                  </>
                )}
              </Button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
