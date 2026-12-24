import { Clock } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";

import { NavItem } from "@/components/ui/NavItem";
import {
  useActiveShift,
  SHIFT_QUERY_KEYS,
} from "../use-shift-reports";
import { ShiftReportModal } from "./ShiftReportModal";
import { OpenShiftDialog } from "./OpenShiftDialog";
import { CloseShiftDialog } from "./CloseShiftDialog";

export function ShiftButton() {
  const { t } = useTranslation("shift");
  const { data: activeShift, isLoading } = useActiveShift();
  const queryClient = useQueryClient();

  const [showOpenDialog, setShowOpenDialog] = useState(false);
  const [showCloseDialog, setShowCloseDialog] = useState(false);
  const [closingShiftId, setClosingShiftId] = useState<string | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [closedShiftId, setClosedShiftId] = useState<string | null>(null);

  const hasActiveShift = activeShift != null;

  const handleClick = () => {
    if (hasActiveShift && activeShift) {
      queryClient.invalidateQueries({ queryKey: SHIFT_QUERY_KEYS.report(activeShift.id) });
      setClosingShiftId(activeShift.id);
      setShowCloseDialog(true);
    } else {
      setShowOpenDialog(true);
    }
  };

  const handleClosed = (shiftId: string) => {
    setClosedShiftId(shiftId);
    setShowReport(true);
  };

  if (isLoading) {
    return <NavItem icon={Clock} label={t("openButton")} disabled />;
  }

  return (
    <>
      <NavItem
        icon={Clock}
        label={t(hasActiveShift ? "activeShift" : "openButton")}
        trailing={hasActiveShift ? <span aria-hidden="true" className="mr-1 size-2 rounded-full bg-success" /> : null}
        onClick={handleClick}
      />

      <OpenShiftDialog open={showOpenDialog} onOpenChange={setShowOpenDialog} />

      <CloseShiftDialog
        open={showCloseDialog}
        onOpenChange={setShowCloseDialog}
        shiftId={closingShiftId}
        onClosed={handleClosed}
      />

      {closedShiftId ? (
        <ShiftReportModal
          shiftId={closedShiftId}
          open={showReport}
          onClose={() => setShowReport(false)}
        />
      ) : null}
    </>
  );
}
