import { Banknote } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { NavItem } from "@/components/ui/NavItem";
import { useActiveShift } from "../use-shift-reports";
import { CashMovementsDialog } from "./CashMovementsDialog";

export function CashMovementsButton() {
  const { t } = useTranslation("shift");
  const { data: activeShift } = useActiveShift();
  const [open, setOpen] = useState(false);

  if (!activeShift) return null;

  return (
    <>
      <NavItem icon={Banknote} label={t("cashMovementsButton")} onClick={() => setOpen(true)} />

      <CashMovementsDialog
        open={open}
        onOpenChange={setOpen}
        shiftId={activeShift.id}
      />
    </>
  );
}