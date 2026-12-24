import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface NoticeProps {
  icon: LucideIcon;
  children: ReactNode;
  tone?: "neutral" | "warning" | "danger";
  className?: string;
}

const TONE_CLASSES = {
  neutral: "bg-fill text-text-secondary",
  warning: "bg-warning/10 text-warning",
  danger: "bg-danger/10 text-danger",
};

function Notice({ icon: Icon, children, tone = "neutral", className }: NoticeProps) {
  return (
    <p
      role={tone === "neutral" ? undefined : "alert"}
      className={cn(
        "flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-sm font-medium",
        TONE_CLASSES[tone],
        className,
      )}
    >
      <Icon className="size-[18px] shrink-0" aria-hidden="true" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}

export { Notice };
