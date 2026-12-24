import type { LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

const COMPACT_STYLES = {
  icon: { item: "max-wide:h-12", label: "max-wide:sr-only" },
  stacked: {
    item: "max-wide:h-14.5 max-wide:flex-col max-wide:gap-1 max-wide:text-2xs max-wide:aria-[current=page]:font-medium",
    label: "max-wide:max-w-full max-wide:leading-tight",
  },
} as const;

interface NavItemProps extends Omit<ComponentProps<"button">, "children"> {
  icon: LucideIcon;
  label: string;
  trailing?: ReactNode;
  compact?: keyof typeof COMPACT_STYLES;
}

function NavItem({ icon: Icon, label, trailing, compact = "icon", className, ...props }: NavItemProps) {
  return (
    <button
      type="button"
      title={label}
      className={cn(
        "relative flex h-11 w-full cursor-pointer items-center gap-2.5 rounded-control px-3 text-base font-medium text-text-secondary",
        "transition-colors duration-150 hover:bg-hover hover:text-text",
        "aria-[current=page]:bg-fill aria-[current=page]:font-semibold aria-[current=page]:text-text",
        "disabled:pointer-events-none disabled:opacity-40",
        "max-wide:justify-center max-wide:px-0",
        COMPACT_STYLES[compact].item,
        className,
      )}
      {...props}
    >
      <Icon className="size-[19px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span className={cn("truncate", COMPACT_STYLES[compact].label)}>{label}</span>
      {trailing ? (
        <span className="ml-auto flex items-center max-wide:absolute max-wide:left-1/2 max-wide:top-1.5 max-wide:ml-1">
          {trailing}
        </span>
      ) : null}
    </button>
  );
}

export { NavItem };
