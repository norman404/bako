import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface SegmentedOption {
  value: string;
  label: string;
  icon?: LucideIcon;
}

interface SegmentedControlProps {
  options: SegmentedOption[];
  activeValue: string;
  onSelect: (value: string) => void;
  className?: string;
  ariaLabel?: string;
  size?: "medium" | "large";
}

function SegmentedControl({ options, activeValue, onSelect, className, ariaLabel, size = "medium" }: SegmentedControlProps) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn("grid auto-cols-[minmax(max-content,1fr)] grid-flow-col gap-0.5 rounded-xl bg-pane p-[3px]", className)}
    >
      {options.map((option) => {
        const isActive = option.value === activeValue;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onSelect(option.value)}
            aria-pressed={isActive}
            className={cn(
              size === "large" ? "h-13" : "h-11",
              "flex cursor-pointer whitespace-nowrap items-center justify-center gap-2 rounded-lg border px-2 text-base transition-colors duration-150",
              isActive
                ? "border-input bg-border-strong font-semibold text-text"
                : "border-transparent font-medium text-text-secondary hover:bg-hover hover:text-text",
            )}
          >
            {Icon ? <Icon className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export { SegmentedControl };
