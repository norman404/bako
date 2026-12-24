import { FieldError } from "@/components/ui/FieldError";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/input";

interface MoneyFieldProps {
  id: string;
  label: string;
  value: string;
  error?: string | null;
  disabled?: boolean;
  autoFocus?: boolean;
  onChange: (value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
}

function MoneyField({ id, label, value, error = null, disabled, autoFocus, onChange, onFocus, onBlur }: MoneyFieldProps) {
  const errorId = `${id}-error`;

  return (
    <FormField label={label} htmlFor={id} className="[&>label]:leading-5">
      <div className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-[28px] text-text-dim"
        >
          $
        </span>
        <Input
          id={id}
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
          onFocus={onFocus}
          onBlur={onBlur}
          className="h-16 rounded-xl pl-11 text-[28px] font-semibold tracking-[-0.02em] aria-invalid:border-danger"
          placeholder="0.00"
          inputMode="decimal"
          autoComplete="off"
          autoFocus={autoFocus}
          disabled={disabled}
          aria-invalid={error !== null}
          aria-describedby={error ? errorId : undefined}
        />
      </div>
      <FieldError id={errorId} message={error} />
    </FormField>
  );
}

export { MoneyField };
