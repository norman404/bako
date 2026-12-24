import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface PaneMessageProps {
  icon: LucideIcon;
  message: string;
  children?: ReactNode;
  className?: string;
}

function PaneMessage({ icon: Icon, message, children, className }: PaneMessageProps) {
  return (
    <div
      className={cn(
        "grid min-h-45 flex-1 place-content-center justify-items-center gap-3 px-5 text-center text-text-dim",
        className,
      )}
    >
      <Icon className="size-8" strokeWidth={1.5} aria-hidden="true" />
      <p className="max-w-80 text-balance">{message}</p>
      {children}
    </div>
  );
}

export { PaneMessage };
