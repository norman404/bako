import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

interface NewButtonProps {
  text: string;
  label: string;
  onClick: () => void;
}

function NewButton({ text, label, onClick }: NewButtonProps) {
  return (
    <Button
      variant="secondary"
      size="medium"
      aria-label={label}
      onClick={onClick}
      className="max-wide:px-3 max-[760px]:size-11 max-[760px]:p-0"
    >
      <Plus className="size-[18px]" aria-hidden="true" />
      <span className="max-[760px]:hidden">{text}</span>
    </Button>
  );
}

export { NewButton };
