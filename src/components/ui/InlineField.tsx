import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

interface InlineFieldProps extends ComponentProps<"input"> {
  label: string;
}

function InlineField({ label, className, ...props }: InlineFieldProps) {
  return (
    <label
      className={cn(
        "flex h-11 min-w-0 cursor-text items-center gap-2 rounded-control border border-input bg-pane px-3",
        "transition-colors duration-150 hover:border-text-dim",
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-ring",
        className,
      )}
    >
      <span className="shrink-0 text-sm font-medium text-text-secondary">{label}</span>
      <input
        className="h-full w-full min-w-0 bg-transparent text-base text-text outline-none placeholder:text-text-dim focus-visible:outline-none"
        {...props}
      />
    </label>
  );
}

export { InlineField };
