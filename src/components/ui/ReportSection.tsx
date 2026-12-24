import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface ReportSectionProps {
  title: string;
  detail?: ReactNode;
  className?: string;
  children: ReactNode;
}

function ReportSection({ title, detail, className, children }: ReportSectionProps) {
  return (
    <section className={cn("grid min-w-0 content-start gap-2.5", className)}>
      <header className="flex items-baseline justify-between gap-3">
        <h3 className="text-base font-semibold">{title}</h3>
        {typeof detail === "string" ? <span className="text-xs text-text-dim">{detail}</span> : detail}
      </header>
      <div className="@container rounded-card bg-tile px-4 py-3">{children}</div>
    </section>
  );
}

export { ReportSection };
