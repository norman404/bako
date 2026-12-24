import { type ComponentProps } from "react";

import { DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface SplitDialogContentProps extends Omit<ComponentProps<typeof DialogContent>, "layout"> {
  asideSize?: "medium" | "large";
}

const ASIDE_SIZE_CLASSES = {
  medium: "max-w-[780px] grid-cols-[252px_minmax(0,1fr)] wide:grid-cols-[300px_minmax(0,1fr)]",
  large: "max-w-[820px] grid-cols-[316px_minmax(0,1fr)] wide:grid-cols-[352px_minmax(0,1fr)]",
};

function SplitDialogContent({ asideSize = "medium", className, ...props }: SplitDialogContentProps) {
  return (
    <DialogContent
      aria-describedby={undefined}
      className={cn("grid grid-rows-[minmax(0,1fr)]", ASIDE_SIZE_CLASSES[asideSize], className)}
      {...props}
    />
  );
}

function SplitDialogAside({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("flex min-h-0 min-w-0 flex-col bg-pane px-5 py-6", className)} {...props} />;
}

function SplitDialogMain({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "scrollbar-thin flex min-h-0 min-w-0 flex-col gap-4 overflow-y-auto p-5 wide:gap-5 wide:p-6",
        className,
      )}
      {...props}
    />
  );
}

export { SplitDialogAside, SplitDialogContent, SplitDialogMain };
