import { CircleAlert, LoaderCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { DialogTitle } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/Notice";

interface OrderDetailFallbackProps {
  title: string;
  isError: boolean;
  onRetry: () => void;
  onClose: () => void;
}

function OrderDetailFallback({ title, isError, onRetry, onClose }: OrderDetailFallbackProps) {
  const { t } = useTranslation("shift");

  return (
    <>
      <DialogTitle>{title}</DialogTitle>
      {isError ? (
        <Notice icon={CircleAlert} tone="danger">
          {t("commandItemsLoadFailed")}
        </Notice>
      ) : (
        <p role="status" className="flex items-center justify-center gap-2.5 py-8 text-text-dim">
          <LoaderCircle className="size-[18px] animate-spin motion-reduce:animate-none" aria-hidden="true" />
          {t("loadingOrder")}
        </p>
      )}
      <footer className="flex justify-end gap-2.5">
        <Button variant="secondary" size="medium" onClick={onClose}>
          {t("cancel")}
        </Button>
        {isError ? (
          <Button variant="cta" size="medium" onClick={onRetry}>
            {t("retry")}
          </Button>
        ) : null}
      </footer>
    </>
  );
}

export { OrderDetailFallback };
