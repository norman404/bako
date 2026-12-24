import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface PaneHeaderProps {
  as?: "h1" | "h2";
  title: ReactNode;
  detail?: ReactNode;
  className?: string;
  children?: ReactNode;
}

function PaneHeader({ as: Heading = "h1", title, detail, className, children }: PaneHeaderProps) {
  const isSectionTitle = Heading === "h1";

  return (
    <header
      data-tauri-drag-region
      className={cn(
        "flex min-h-17 shrink-0 items-center justify-between gap-3 px-4 py-2 short:min-h-15 wide:gap-4 wide:px-5",
        className,
      )}
    >
      <div className={cn("pointer-events-none", isSectionTitle ? "shrink-0" : "min-w-0")}>
        <Heading className={cn("heading max-wide:text-lg", !isSectionTitle && "[overflow-wrap:anywhere]")}>{title}</Heading>
        {detail ? <p className="mt-0.5 text-xs text-text-dim">{detail}</p> : null}
      </div>
      {children}
    </header>
  );
}

export { PaneHeader };
