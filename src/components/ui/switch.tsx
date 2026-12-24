import { type ComponentProps } from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";

import { cn } from "@/lib/utils";

type SwitchProps = ComponentProps<typeof SwitchPrimitive.Root>;

function Switch({ className, ref, ...props }: SwitchProps) {
  return (
    <SwitchPrimitive.Root
      ref={ref}
      data-slot="switch"
      className={cn(
        "peer inline-flex h-6.5 w-10.5 shrink-0 cursor-pointer items-center rounded-full border-[1.5px] transition-colors duration-150 ease-out",
        "data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=unchecked]:border-input data-[state=unchecked]:bg-pane",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block h-4 w-4 rounded-full transition-[transform,background-color] duration-150 ease-out data-[state=checked]:translate-x-[19.5px] data-[state=checked]:bg-on-primary data-[state=unchecked]:translate-x-[3.5px] data-[state=unchecked]:bg-text-dim"
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
export type { SwitchProps };
