import { LayoutDashboard, Settings } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { NavItem } from "@/components/ui/NavItem";
import { IS_MAC } from "@/lib/platform";
import { cn } from "@/lib/utils";
import { CashMovementsButton, DeliveryPendingButton, SalesButton, ShiftButton } from "@/modules/shift-reports";

interface PosSidebarProps {
  children?: ReactNode;
  shiftManagementEnabled: boolean;
  onOpenAdmin: () => void;
  onOpenSettings: () => void;
}

export function PosSidebar({ children, shiftManagementEnabled, onOpenAdmin, onOpenSettings }: PosSidebarProps) {
  const { t } = useTranslation("app");

  return (
    <nav aria-label={t("sidebar.ariaLabel")} className="flex min-h-0 flex-col bg-pane px-3 pb-3 wide:px-2.5">
      <div className={cn("shrink-0", IS_MAC ? "h-17 short:h-15" : "h-3")} data-tauri-drag-region />
      {children}
      <div className="grid shrink-0 gap-0.5 wide:mt-auto wide:pt-3">
        {shiftManagementEnabled ? (
          <>
            <ShiftButton />
            <CashMovementsButton />
          </>
        ) : null}
        <SalesButton />
        <DeliveryPendingButton />
        <NavItem icon={LayoutDashboard} label={t("sidebar.administration")} onClick={onOpenAdmin} />
        <NavItem icon={Settings} label={t("sidebar.settings")} onClick={onOpenSettings} />
      </div>
    </nav>
  );
}
