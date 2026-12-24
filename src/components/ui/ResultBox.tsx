import { CircleAlert } from "lucide-react";

import { cn } from "@/lib/utils";

type ResultTone = "neutral" | "success" | "warning" | "danger";

interface ResultBoxProps {
  label: string;
  value: string | null;
  detail?: string;
  tone?: ResultTone;
  className?: string;
}

const TONE_CLASSES: Record<ResultTone, string> = {
  neutral: "bg-fill",
  success: "bg-success/15",
  warning: "bg-warning/15",
  danger: "bg-danger/10 text-danger",
};

const VALUE_CLASSES: Record<ResultTone, string> = {
  neutral: "",
  success: "text-success",
  warning: "text-warning",
  danger: "",
};

function ResultBox({ label, value, detail, tone = "neutral", className }: ResultBoxProps) {
  return (
    <div
      role="status"
      className={cn(
        "flex min-h-20 items-center justify-between gap-3 rounded-xl px-4 text-md font-[550]",
        TONE_CLASSES[tone],
        className,
      )}
    >
      <span className="grid gap-0.5">
        <span className="flex items-center gap-2">
          {tone === "danger" ? <CircleAlert className="size-5 shrink-0" aria-hidden="true" /> : null}
          {label}
        </span>
        {detail ? <span className="text-xs font-normal text-text-secondary">{detail}</span> : null}
      </span>{" "}
      <span className={cn("text-display font-[640] leading-none tracking-[-0.03em]", VALUE_CLASSES[tone])}>
        {value ?? "—"}
      </span>
    </div>
  );
}

export { ResultBox };
export type { ResultTone };
