import { Minus, Plus } from "lucide-react";

interface StepperProps {
  value: number;
  decreaseLabel: string;
  increaseLabel: string;
  onDecrease: () => void;
  onIncrease: () => void;
}

const STEP_CLASS_NAME =
  "grid size-11 cursor-pointer place-items-center rounded-control text-text-muted transition-colors duration-150 hover:bg-border-strong hover:text-text disabled:pointer-events-none disabled:opacity-40";

function Stepper({ value, decreaseLabel, increaseLabel, onDecrease, onIncrease }: StepperProps) {
  return (
    <div className="inline-grid shrink-0 grid-cols-[44px_32px_44px] items-center rounded-control bg-pane">
      <button type="button" className={STEP_CLASS_NAME} aria-label={decreaseLabel} onClick={onDecrease}>
        <Minus className="size-[18px]" aria-hidden="true" />
      </button>
      <span className="text-center text-base font-semibold">{value}</span>
      <button type="button" className={STEP_CLASS_NAME} aria-label={increaseLabel} onClick={onIncrease}>
        <Plus className="size-[18px]" aria-hidden="true" />
      </button>
    </div>
  );
}

export { Stepper };
