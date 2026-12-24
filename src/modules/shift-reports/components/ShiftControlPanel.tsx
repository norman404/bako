import { CircleAlert, LoaderCircle, Printer, ReceiptText } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ListDetail, ListPane, ListRow } from "@/components/ui/ListDetail";
import { PaneHeader } from "@/components/ui/PaneHeader";
import { PaneMessage } from "@/components/ui/PaneMessage";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { formatPosCurrency } from "@/lib/currency";
import { getKitchenCommandLabels, getReceiptLabels } from "@/modules/checkout";
import { useCategories } from "@/modules/menu";
import { PRINTER_ROLE, usePrinters } from "@/modules/printer";
import { useSettingsStore } from "@/modules/settings";

import { reprintCommand } from "../lib/reprint-command";
import { reprintOrder } from "../lib/reprint-order";
import { reprintShiftReport } from "../lib/reprint-shift-report";
import { SALE_ACTION, type SaleAction } from "../lib/sales-list";
import { getShiftReportLabels } from "../lib/shift-report-labels";
import { sortShiftList } from "../list-order";
import type { CommandItemSelection, OrderDetail } from "../order-management";
import type { ShiftHistoryItem, ShiftReport, ShiftReportOrder } from "../shift";
import { useFetchOrderDetail } from "../use-order-management";
import { useShiftHistory, useShiftReport } from "../use-shift-reports";
import { CommandReprintDialog } from "./CommandReprintDialog";
import { EditOrderModal } from "./EditOrderModal";
import { SalesList, SalesTotal } from "./SalesList";
import { ShiftDayText, ShiftHoursText } from "./ShiftPeriodText";
import { ShiftReportView } from "./ShiftReportView";
import { VoidOrderConfirm } from "./VoidOrderConfirm";

const SHIFT_TAB = {
  REPORT: "report",
  SALES: "sales",
} as const;

type ShiftTab = (typeof SHIFT_TAB)[keyof typeof SHIFT_TAB];

export function ShiftControlPanel() {
  const { t } = useTranslation("shift");
  const historyQuery = useShiftHistory();
  const shiftListOrder = useSettingsStore((state) => state.shiftListOrder);
  const [selectedShiftId, setSelectedShiftId] = useState<string | null>(null);
  const [tab, setTab] = useState<ShiftTab>(SHIFT_TAB.REPORT);

  const shifts = sortShiftList(historyQuery.data ?? [], (shift) => shift.openedAt, shiftListOrder);
  const selected = shifts.find((shift) => shift.shiftId === selectedShiftId) ?? findCurrentShift(shifts);

  return (
    <ListDetail>
      <ListPane
        title={t("panelTitle")}
        action={
          shifts.length > 0 ? (
            <span className="text-xs text-text-dim">{t("totalShifts", { count: shifts.length })}</span>
          ) : null
        }
        query={historyQuery}
        empty={shifts.length > 0 ? null : { icon: ReceiptText, message: t("emptyHistory") }}
      >
        {shifts.map((shift) => (
          <ListRow
            key={shift.shiftId}
            isSelected={shift.shiftId === selected?.shiftId}
            title={<ShiftDayText openedAt={shift.openedAt} />}
            detail={<ShiftHoursText openedAt={shift.openedAt} closedAt={shift.closedAt} />}
            trailing={
              <span className="grid shrink-0 justify-items-end gap-0.5 text-right">
                <span className="font-medium">{formatPosCurrency(shift.totalSales)}</span>{" "}
                {shift.closedAt ? (
                  <span className="text-xs text-text-dim">{t("orderCount", { count: shift.totalOrders })}</span>
                ) : (
                  <Badge variant="success" className="-mr-2 h-5">
                    {t("activeShift")}
                  </Badge>
                )}
              </span>
            }
            onSelect={() => setSelectedShiftId(shift.shiftId)}
          />
        ))}
      </ListPane>
      <div className="flex min-h-0 min-w-0 flex-col bg-surface-raised">
        {selected ? <ShiftDetail key={selected.shiftId} shift={selected} tab={tab} onTabChange={setTab} /> : null}
      </div>
    </ListDetail>
  );
}

function findCurrentShift(shifts: ShiftHistoryItem[]): ShiftHistoryItem | undefined {
  const [newest] = sortShiftList(shifts, (shift) => shift.openedAt, "descending");
  return shifts.find((shift) => shift.closedAt === null) ?? newest;
}

interface ShiftDetailProps {
  shift: ShiftHistoryItem;
  tab: ShiftTab;
  onTabChange: (tab: ShiftTab) => void;
}

function ShiftDetail({ shift, tab, onTabChange }: ShiftDetailProps) {
  const { t } = useTranslation("shift");
  const { data: report, isLoadingError, refetch } = useShiftReport(shift.shiftId);
  const locale = useSettingsStore((state) => state.locale);
  const { data: printers = [] } = usePrinters();
  const receiptPrinters = printers.filter((printer) => printer.role === PRINTER_ROLE.RECEIPT);
  const receiptPrinter = receiptPrinters.find((printer) => printer.isDefault) ?? receiptPrinters[0] ?? null;

  async function handleReprintReport(shiftReport: ShiftReport) {
    if (!receiptPrinter) {
      toast.error(t("noPrinterConfigured"));
      return;
    }
    const result = await reprintShiftReport(shiftReport, receiptPrinter, getShiftReportLabels(t), locale);
    if (result.isErr()) toast.error(t("reprintFailed"));
    else toast.success(t("reportReprinted"));
  }

  return (
    <>
      <PaneHeader
        as="h2"
        title={<ShiftDayText openedAt={shift.openedAt} />}
        detail={<ShiftHoursText openedAt={shift.openedAt} closedAt={shift.closedAt} />}
        className="flex-wrap gap-y-2 px-5 wide:flex-nowrap wide:px-6"
      >
        <SegmentedControl
          ariaLabel={t("shiftTabsLabel")}
          activeValue={tab}
          onSelect={(value) => onTabChange(value as ShiftTab)}
          options={[
            { value: SHIFT_TAB.REPORT, label: t("reportTab") },
            { value: SHIFT_TAB.SALES, label: report ? t("salesTab", { count: report.orders.length }) : t("salesTabEmpty") },
          ]}
          className="ml-auto max-wide:order-last max-wide:w-full"
        />
        <Button
          variant="secondary"
          size="medium"
          aria-label={t("reprintShiftReport")}
          disabled={!report}
          onClick={() => {
            if (report) void handleReprintReport(report);
          }}
        >
          <Printer className="size-[18px]" aria-hidden="true" />
          <span className="max-wide:hidden">{t("reprintShiftReport")}</span>
          <span className="wide:hidden">{t("reprintShort")}</span>
        </Button>
      </PaneHeader>
      {report ? (
        <>
          <div className="scrollbar-thin relative flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5 pb-6 pt-1 wide:px-6">
            {tab === SHIFT_TAB.REPORT ? (
              <ShiftReportView report={report} />
            ) : (
              <ShiftSales orders={report.orders} receiptPrinter={receiptPrinter} />
            )}
          </div>
          {tab === SHIFT_TAB.SALES && report.orders.length > 0 ? (
            <footer className="shrink-0 px-5 py-4 wide:px-6">
              <SalesTotal orders={report.orders} />
            </footer>
          ) : null}
        </>
      ) : isLoadingError ? (
        <PaneMessage icon={CircleAlert} message={t("reportLoadFailed")}>
          <Button variant="secondary" size="medium" onClick={() => void refetch()}>
            {t("retry")}
          </Button>
        </PaneMessage>
      ) : (
        <p role="status" className="flex flex-1 items-center justify-center gap-2.5 text-text-dim">
          <LoaderCircle className="size-[18px] animate-spin motion-reduce:animate-none" aria-hidden="true" />
          {t("loadingReport")}
        </p>
      )}
    </>
  );
}

interface ShiftSalesProps {
  orders: ShiftReportOrder[];
  receiptPrinter: Parameters<typeof reprintOrder>[1];
}

interface OpenSaleAction {
  action: SaleAction;
  order: ShiftReportOrder;
}

function ShiftSales({ orders, receiptPrinter }: ShiftSalesProps) {
  const { t, i18n } = useTranslation("shift");
  const { data: printers = [] } = usePrinters();
  const { data: categories = [] } = useCategories();
  const comandaHeaderText = useSettingsStore((state) => state.comandaHeaderText);
  const fetchOrderDetail = useFetchOrderDetail();
  const [openAction, setOpenAction] = useState<OpenSaleAction | null>(null);

  async function handleReprintReceipt(order: ShiftReportOrder) {
    if (!receiptPrinter) {
      toast.error(t("noPrinterConfigured"));
      return;
    }
    try {
      const orderDetail = await fetchOrderDetail(order.orderId);
      const result = await reprintOrder(orderDetail, receiptPrinter, getReceiptLabels(t), i18n.language);
      if (result.isErr()) toast.error(t("reprintFailed"));
      else toast.success(t("orderReprinted", { ticketNumber: order.ticketNumber }));
    } catch {
      toast.error(t("reprintFailed"));
    }
  }

  async function handlePrintCommand(orderDetail: OrderDetail, selections: CommandItemSelection[]): Promise<boolean> {
    try {
      const headerText = comandaHeaderText?.trim() || "COMANDA";
      const { printedCount, errors } = await reprintCommand(
        orderDetail,
        printers,
        categories,
        headerText,
        getKitchenCommandLabels(t),
        selections,
      );
      if (errors.length > 0) {
        toast.error(t("reprintFailed"));
        return false;
      }
      if (printedCount === 0) {
        toast.error(t("noCommandPrinterConfigured"));
        return false;
      }
      toast.success(t("commandReprinted", { ticketNumber: orderDetail.ticketNumber }));
      return true;
    } catch {
      toast.error(t("reprintFailed"));
      return false;
    }
  }

  function handleAction(action: SaleAction, order: ShiftReportOrder) {
    if (action === SALE_ACTION.RECEIPT) void handleReprintReceipt(order);
    else setOpenAction({ action, order });
  }

  const closeAction = () => setOpenAction(null);

  return (
    <>
      <SalesList orders={orders} onAction={handleAction} />
      {openAction?.action === SALE_ACTION.VOID ? (
        <VoidOrderConfirm
          orderId={openAction.order.orderId}
          ticketNumber={openAction.order.ticketNumber}
          open
          onClose={closeAction}
        />
      ) : null}
      {openAction?.action === SALE_ACTION.EDIT ? (
        <EditOrderModal orderId={openAction.order.orderId} onClose={closeAction} />
      ) : null}
      {openAction?.action === SALE_ACTION.COMMAND ? (
        <CommandReprintDialog
          orderId={openAction.order.orderId}
          onClose={closeAction}
          onPrint={handlePrintCommand}
        />
      ) : null}
    </>
  );
}
