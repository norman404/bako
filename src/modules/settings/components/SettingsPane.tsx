import type { ReactNode } from "react";

import { PaneHeader } from "@/components/ui/PaneHeader";

interface SettingsPaneProps {
  title: string;
  detail?: ReactNode;
  children: ReactNode;
}

export function SettingsPane({ title, detail, children }: SettingsPaneProps) {
  return (
    <section aria-label={title} className="flex min-h-0 flex-1 flex-col bg-surface-raised">
      <div className="shrink-0" data-tauri-drag-region>
        <PaneHeader title={title} className="max-w-3xl px-5 wide:px-6">
          {detail}
        </PaneHeader>
      </div>
      <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="grid max-w-3xl gap-2 px-5 pb-5 pt-1 wide:px-6">{children}</div>
      </div>
    </section>
  );
}
