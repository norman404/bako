import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  children: ReactNode;
  className?: string;
}

function EmptyState({ children, className }: EmptyStateProps) {
  return (
    <div className={cn(
      "px-4 py-8 text-center text-base text-text-dim",
      className
    )}>
      {children}
    </div>
  );
}

export { EmptyState };
