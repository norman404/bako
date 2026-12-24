import type { CSSProperties } from "react";
import { Toaster as SonnerToaster } from "sonner";

const TOASTER_STYLE: CSSProperties & Record<`--${string}`, string> = {
  left: "var(--toaster-center, 50%)",
  "--width": "min(356px, var(--toaster-width, 356px))",
  "--normal-bg": "var(--color-border-strong)",
  "--normal-text": "var(--color-text)",
  "--normal-border": "transparent",
  "--border-radius": "var(--radius-xl)",
};

function Toaster() {
  return (
    <SonnerToaster
      theme="dark"
      closeButton
      position="bottom-center"
      offset={{ bottom: "var(--toaster-bottom, 24px)" }}
      style={TOASTER_STYLE}
      toastOptions={{
        classNames: {
          toast: "pr-12! font-sans! text-base! shadow-raised!",
          title: "font-medium!",
          description: "text-sm! text-text-muted!",
          success: "[&_[data-icon]]:text-success",
          warning: "[&_[data-icon]]:text-warning",
          error: "[&_[data-icon]]:text-danger",
          closeButton:
            "top-1/2! right-2! left-auto! h-9! w-9! translate-x-0! -translate-y-1/2! transform-none! rounded-md! border-0! bg-transparent! text-text-muted! hover:bg-hover! [&>svg]:h-4 [&>svg]:w-4",
        },
      }}
    />
  );
}

export { Toaster };
