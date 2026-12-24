import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/FieldError";
import { PaneHeader } from "@/components/ui/PaneHeader";

interface EditorPaneProps {
  title: string;
  submitLabel: string;
  isSaving: boolean;
  isSubmitDisabled?: boolean;
  error: string | null;
  removeAction?: ReactNode;
  secondaryAction?: ReactNode;
  onSubmit: () => Promise<void>;
  children: ReactNode;
}

function EditorPane({
  title,
  submitLabel,
  isSaving,
  isSubmitDisabled = false,
  error,
  removeAction,
  secondaryAction,
  onSubmit,
  children,
}: EditorPaneProps) {
  return (
    <section aria-label={title} className="flex min-h-0 min-w-0 flex-col bg-surface-raised">
      <PaneHeader as="h2" title={title} className="px-5 wide:px-6" />
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => {
          event.preventDefault();
          void onSubmit();
        }}
      >
        <div className="scrollbar-thin relative grid min-h-0 flex-1 content-start gap-3.5 overflow-y-auto overscroll-contain px-5 pb-5 pt-1 wide:px-6">
          {children}
        </div>
        {error ? (
          <div className="shrink-0 px-5 pt-3 wide:px-6">
            <FieldError message={error} />
          </div>
        ) : null}
        <footer className="flex shrink-0 items-center gap-3 px-5 pb-4 pt-3 wide:px-6">
          {removeAction}
          <div className="ml-auto flex items-center gap-2.5">
            {secondaryAction}
            <Button type="submit" size="medium" disabled={isSaving || isSubmitDisabled}>
              {submitLabel}
            </Button>
          </div>
        </footer>
      </form>
    </section>
  );
}

export { EditorPane };
