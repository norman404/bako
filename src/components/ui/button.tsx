import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { type ComponentProps } from "react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  [
    "inline-flex cursor-pointer gap-2",
    "rounded-control text-base font-[550]",
    "transition-colors duration-150 ease-out",
    "disabled:pointer-events-none disabled:opacity-40",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        default: "bg-primary text-on-primary hover:bg-primary-strong active:bg-primary-pressed",
        secondary: "bg-fill text-text hover:bg-border-strong active:bg-tile",
        outline: "border border-input bg-transparent text-text hover:bg-hover active:bg-fill",
        ghost: "bg-transparent text-text-secondary hover:bg-hover hover:text-text active:bg-fill",
        danger: "bg-danger text-on-primary hover:bg-danger-strong active:bg-danger-pressed",
        "danger-ghost": "bg-transparent text-danger hover:bg-danger/10 active:bg-danger/20",
        cta: "bg-cta text-on-cta font-semibold hover:bg-cta-strong active:bg-primary-pressed",
      },
      size: {
        small: "h-9 px-3 text-sm whitespace-nowrap items-center justify-center",
        medium: "h-11 px-4 whitespace-nowrap items-center justify-center",
        large: "h-13 rounded-lg px-6 text-md whitespace-nowrap items-center justify-center",
        icon: "h-11 w-11 p-0 whitespace-nowrap items-center justify-center",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

interface ButtonProps
  extends ComponentProps<"button">,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

function Button({
  className,
  variant,
  size,
  asChild = false,
  type = "button",
  ref,
  ...props
}: ButtonProps) {
  const buttonClassName = cn(buttonVariants({ variant, size }), className);

  if (asChild) {
    return <Slot ref={ref} data-slot="button" className={buttonClassName} {...props} />;
  }

  return (
    <button
      ref={ref}
      data-slot="button"
      className={buttonClassName}
      type={type}
      {...props}
    />
  );
}

export { Button, buttonVariants };
export type { ButtonProps };
