import { LayoutDashboard } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { AdminSidebar } from "@/app/admin-sidebar";
import { getVisibleNavigationEntries, type ModuleManifest } from "@/app/module-manifest";
import { PaneMessage } from "@/components/ui/PaneMessage";
import { useFeatureFlagsStore } from "@/modules/feature-flags";

interface AdminWorkspaceProps {
  registry: ModuleManifest[];
  onOpenPos: () => void;
  onOpenSettings: () => void;
}

export function AdminWorkspace({ registry, onOpenPos, onOpenSettings }: AdminWorkspaceProps) {
  const { t } = useTranslation("admin");
  const flags = useFeatureFlagsStore((state) => state.flags);
  const entries = getVisibleNavigationEntries(registry, "admin", flags);
  const [selectedEntryId, setSelectedEntryId] = useState("dashboard");
  const activeEntry = entries.find((entry) => entry.id === selectedEntryId) ?? entries[0];

  return (
    <div className="grid h-dvh grid-cols-[76px_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] overflow-hidden bg-surface text-text wide:grid-cols-[208px_minmax(0,1fr)]">
      <AdminSidebar
        entries={entries}
        activeEntryId={activeEntry?.id}
        onSelect={setSelectedEntryId}
        onOpenPos={onOpenPos}
        onOpenSettings={onOpenSettings}
      />
      <main className="flex min-h-0 min-w-0 flex-col">
        {activeEntry ? (
          <activeEntry.Component key={activeEntry.id} />
        ) : (
          <PaneMessage icon={LayoutDashboard} message={t("empty.noEntries")} />
        )}
      </main>
    </div>
  );
}
