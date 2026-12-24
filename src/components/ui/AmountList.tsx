import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

interface AmountRowProps {
  label: ReactNode;
  value?: string | null;
  variant?: "default" | "strong" | "detail";
  valueClassName?: string;
}

const ROW_CLASSES = {
  default: "[&>dt]:text-text-secondary",
  strong: "font-semibold",
  detail: "pl-4 text-sm text-text-dim",
};

function AmountList({ className, ...props }: ComponentProps<"dl">) {
  return <dl className={cn("grid", className)} {...props} />;
}

function AmountRow({ label, value, variant = "default", valueClassName }: AmountRowProps) {
  return (
    <div className={cn("flex items-baseline justify-between gap-3", ROW_CLASSES[variant])}>
      <dt className="min-w-0 [overflow-wrap:anywhere]">{label}</dt>{" "}
      {value ? <dd className={cn("shrink-0", valueClassName)}>{value}</dd> : null}
    </div>
  );
}

export { AmountList, AmountRow };
