import { type ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-[7px] px-2 text-xs font-[550]",
  {
    variants: {
      variant: {
        default: "bg-primary/15 text-primary-strong",
        secondary: "bg-fill text-text-muted",
        success: "bg-success/15 text-success",
        warning: "bg-warning/15 text-warning",
        destructive: "bg-danger/15 text-danger",
        outline: "border border-border-strong text-text",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends ComponentProps<"div">,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ref, ...props }: BadgeProps) {
  return <div ref={ref} data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
