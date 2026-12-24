import { type ComponentProps } from "react";

import { cn } from "@/lib/utils";

function Input({ className, type, ref, ...props }: ComponentProps<"input">) {
  return (
    <input
      ref={ref}
      type={type}
      data-slot="input"
      className={cn(
        "h-11 w-full rounded-control border border-input bg-pane px-3",
        "text-base text-text",
        "placeholder:text-text-dim",
        "transition-colors duration-150 hover:border-text-dim",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-text",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
