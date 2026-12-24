import { CircleAlert, LoaderCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/Notice";
import { describeShiftDay, describeShiftHours } from "../lib/shift-dates";
import type { ShiftReport } from "../shift";
import { useShiftReport } from "../use-shift-reports";
import { SalesList, SalesTotal } from "./SalesList";
import { ShiftReportView } from "./ShiftReportView";

interface ShiftReportModalProps {
  shiftId: string;
  open: boolean;
  onClose: () => void;
}

export function ShiftReportModal({ shiftId, open, onClose }: ShiftReportModalProps) {
  const { t } = useTranslation(["shift", "common"]);
  const { data: report, isError, refetch } = useShiftReport(shiftId);

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <DialogContent aria-describedby={undefined} className="flex max-w-[780px] flex-col bg-surface-raised">
        <header className="flex items-center justify-between gap-4 px-5 pb-3 pt-5 wide:px-6">
          <div className="grid gap-1">
            <DialogTitle className="text-md">{t("reportTitle")}</DialogTitle>
            {report ? <ShiftPeriodLine report={report} /> : null}
          </div>
          <Button variant="secondary" size="medium" onClick={onClose}>
            {t("common:close")}
          </Button>
        </header>
        <div className="scrollbar-thin min-h-0 overflow-y-auto overscroll-contain px-5 pb-6 pt-1 wide:px-6">
          {report ? (
            <>
              <ShiftReportView report={report} />
              <section className="mt-6 grid gap-3">
                <h3 className="text-base font-semibold">{t("salesList")}</h3>
                <SalesList orders={report.orders} />
                {report.orders.length > 0 ? <SalesTotal orders={report.orders} /> : null}
              </section>
            </>
          ) : isError ? (
            <div className="grid justify-items-start gap-3">
              <Notice icon={CircleAlert} tone="danger" className="w-full">
                {t("reportLoadFailed")}
              </Notice>
              <Button variant="secondary" size="medium" onClick={() => void refetch()}>
                {t("retry")}
              </Button>
            </div>
          ) : (
            <p role="status" className="flex items-center justify-center gap-2.5 py-16 text-text-dim">
              <LoaderCircle className="size-[18px] animate-spin motion-reduce:animate-none" aria-hidden="true" />
              {t("loadingReport")}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ShiftPeriodLine({ report }: { report: ShiftReport }) {
  const { t, i18n } = useTranslation("shift");
  if (!report.closedAt) return null;
  return (
    <p className="text-xs text-text-dim">
      {t("reportPeriod", {
        ...describeShiftDay(report.openedAt, new Date(), i18n.language),
        ...describeShiftHours(report.openedAt, report.closedAt, i18n.language),
      })}
    </p>
  );
}
