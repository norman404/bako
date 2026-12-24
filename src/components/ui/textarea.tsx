import { type ComponentProps } from "react";

import { cn } from "@/lib/utils";

function Textarea({ className, ref, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      ref={ref}
      data-slot="textarea"
      className={cn(
        "min-h-[88px] w-full resize-none rounded-control border border-input bg-pane px-3 py-2.5",
        "text-base text-text",
        "placeholder:text-text-dim",
        "transition-colors duration-150 hover:border-text-dim",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
