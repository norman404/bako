import type { LucideIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

interface RemoveActionProps {
  icon: LucideIcon;
  label: string;
  title: string;
  description: string;
  isPending: boolean;
  isDisabled?: boolean;
  onConfirm: () => Promise<void>;
}

function RemoveAction({ icon: Icon, label, title, description, isPending, isDisabled = false, onConfirm }: RemoveActionProps) {
  const [isConfirming, setIsConfirming] = useState(false);

  async function handleConfirm() {
    await onConfirm();
    setIsConfirming(false);
  }

  return (
    <>
      <Button
        variant="danger-ghost"
        size="medium"
        className="-ml-3 px-3"
        disabled={isDisabled || isPending}
        onClick={() => setIsConfirming(true)}
      >
        <Icon className="size-[18px]" aria-hidden="true" />
        {label}
      </Button>
      <ConfirmDialog
        open={isConfirming}
        onOpenChange={setIsConfirming}
        title={title}
        description={description}
        confirmLabel={label}
        confirmVariant="danger"
        confirmIcon={Icon}
        isLoading={isPending}
        onConfirm={() => void handleConfirm()}
      />
    </>
  );
}

export { RemoveAction };
