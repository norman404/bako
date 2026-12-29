import { CircleAlert, LoaderCircle, ReceiptText } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { AmountList, AmountRow } from "@/components/ui/AmountList";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { DialogActions } from "@/components/ui/DialogActions";
import { EmptyState } from "@/components/ui/EmptyState";
import { Notice } from "@/components/ui/Notice";
import { SearchInput } from "@/components/ui/SearchInput";
import { SplitDialogAside, SplitDialogContent, SplitDialogMain } from "@/components/ui/SplitDialog";
import { formatPosCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { describeModifiers } from "../lib/describe-modifiers";
import { filterReopenableSales } from "../lib/reopened-order";
import { formatOrderMoment } from "../lib/shift-dates";
import type { OrderDetail, OrderDetailItem, ReopenableSale } from "../order-management";
import { useReopenedOrderStore } from "../reopened-order-store";
import { useOrderDetail, useReopenableSales } from "../use-order-management";
import { OrderHistory } from "./OrderHistory";

interface ReopenSaleDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ReopenSaleDialog({ isOpen, onClose }: ReopenSaleDialogProps) {
  const { data: sales = [], isPending, isError, refetch } = useReopenableSales({ enabled: isOpen });

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {sales.length > 0 ? (
        <SplitDialogContent asideSize="large" className="h-[620px]">
          <SalePicker sales={sales} onClose={onClose} />
        </SplitDialogContent>
      ) : (
        <DialogContent aria-describedby={undefined} className="grid max-w-[420px] gap-5 p-6">
          <NoSales isPending={isPending} isError={isError} onRetry={() => void refetch()} onClose={onClose} />
        </DialogContent>
      )}
    </Dialog>
  );
}

interface NoSalesProps {
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  onClose: () => void;
}

function NoSales({ isPending, isError, onRetry, onClose }: NoSalesProps) {
  const { t } = useTranslation(["shift", "common"]);

  return (
    <>
      <DialogTitle>{t("reopen.button")}</DialogTitle>
      {isError ? (
        <Notice icon={CircleAlert} tone="danger">
          {t("reopen.loadFailed")}
        </Notice>
      ) : isPending ? (
        <LoadingOrder />
      ) : (
        <EmptyState className="grid justify-items-center gap-3">
          <ReceiptText className="size-8" aria-hidden="true" />
          {t("reopen.empty")}
        </EmptyState>
      )}
      <footer className="flex justify-end gap-2.5">
        <Button variant="secondary" size="medium" onClick={onClose}>
          {t("common:close")}
        </Button>
        {isError ? (
          <Button variant="cta" size="medium" onClick={onRetry}>
            {t("retry")}
          </Button>
        ) : null}
      </footer>
    </>
  );
}

interface SalePickerProps {
  sales: ReopenableSale[];
  onClose: () => void;
}

function SalePicker({ sales, onClose }: SalePickerProps) {
  const { t, i18n } = useTranslation("shift");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const visibleSales = filterReopenableSales(sales, query);
  const selected = visibleSales.find((sale) => sale.id === selectedId) ?? visibleSales[0];
  const now = new Date();

  return (
    <>
      <SplitDialogAside>
        <DialogTitle className="text-md">{t("reopen.button")}</DialogTitle>
        <SearchInput
          value={query}
          aria-label={t("reopen.searchLabel")}
          placeholder={t("reopen.searchPlaceholder")}
          autoComplete="off"
          containerClassName="mt-4"
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
        <ul className="scrollbar-thin -mx-3 mt-3 grid min-h-0 content-start gap-0.5 overflow-y-auto overscroll-contain">
          {visibleSales.map((sale) => (
            <li key={sale.id}>
              <button
                type="button"
                aria-current={sale.id === selected?.id ? "true" : undefined}
                onClick={() => setSelectedId(sale.id)}
                className={cn(
                  "grid min-h-15 w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] content-center gap-x-2 gap-y-0.5 rounded-control px-3 py-2 text-left transition-colors duration-150",
                  sale.id === selected?.id ? "bg-fill" : "hover:bg-hover",
                )}
              >
                <span className="font-[550] leading-5 [overflow-wrap:anywhere]">
                  #{sale.ticketNumber} {sale.orderName}
                </span>{" "}
                <span className="text-right font-[550] leading-5">{formatPosCurrency(sale.total)}</span>{" "}
                <time dateTime={sale.createdAt.toISOString()} className="text-xs text-text-secondary">
                  {formatOrderMoment(sale.createdAt, now, i18n.language)}
                </time>{" "}
                {sale.isModified ? (
                  <span className="text-right text-xs text-warning">{t("history.modified")}</span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      </SplitDialogAside>
      <SplitDialogMain>
        {selected ? (
          <SelectedSale key={selected.id} saleId={selected.id} onClose={onClose} />
        ) : (
          <EmptyState className="my-auto">{t("reopen.noMatches")}</EmptyState>
        )}
      </SplitDialogMain>
    </>
  );
}

interface SelectedSaleProps {
  saleId: string;
  onClose: () => void;
}

function SelectedSale({ saleId, onClose }: SelectedSaleProps) {
  const { t } = useTranslation(["shift", "common"]);
  const { data: order, isError, refetch } = useOrderDetail(saleId);
  const reopen = useReopenedOrderStore((state) => state.reopen);

  return (
    <>
      {order ? (
        <SaleSummary order={order} />
      ) : isError ? (
        <Notice icon={CircleAlert} tone="danger">
          {t("commandItemsLoadFailed")}
        </Notice>
      ) : (
        <LoadingOrder />
      )}
      <DialogActions
        cancelLabel={t("common:close")}
        confirmLabel={t(isError ? "retry" : "reopen.confirm")}
        isConfirmDisabled={!order && !isError}
        onCancel={onClose}
        onConfirm={() => {
          if (!order) {
            void refetch();
            return;
          }
          reopen(order);
          onClose();
        }}
      />
    </>
  );
}

function SaleSummary({ order }: { order: OrderDetail }) {
  return (
    <>
      <header className="flex items-baseline justify-between gap-3">
        <h3 className="min-w-0 text-lg font-semibold [overflow-wrap:anywhere]">
          #{order.ticketNumber} {order.orderName}
        </h3>
        <span className="text-lg font-[640]">{formatPosCurrency(order.total)}</span>
      </header>
      <AmountList className="gap-2.5">
        {order.items.map((item) => (
          <AmountRow
            key={item.id}
            label={<ItemLabel item={item} />}
            value={formatPosCurrency(item.unitPrice * item.quantity - item.discountAmount)}
          />
        ))}
      </AmountList>
      <OrderHistory soldAt={order.createdAt} changes={order.changes} />
    </>
  );
}

function ItemLabel({ item }: { item: OrderDetailItem }) {
  const modifiers = describeModifiers(item.modifiers);

  return (
    <>
      {item.quantity} {item.productName}
      {modifiers.length > 0 ? <span className="mt-0.5 block text-xs text-text-dim">{modifiers.join(", ")}</span> : null}
    </>
  );
}

function LoadingOrder() {
  const { t } = useTranslation("shift");

  return (
    <p role="status" className="flex items-center justify-center gap-2.5 py-8 text-text-dim">
      <LoaderCircle className="size-[18px] animate-spin motion-reduce:animate-none" aria-hidden="true" />
      {t("loadingOrder")}
    </p>
  );
}
