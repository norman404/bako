import type { FocusEvent, KeyboardEvent } from "react";

import { FieldError } from "@/components/ui/FieldError";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/input";
import { isSubmitKey } from "@/lib/submit-key";

interface MoneyFieldProps {
  id: string;
  label: string;
  value: string;
  error?: string | null;
  disabled?: boolean;
  autoFocus?: boolean;
  selectOnFocus?: boolean;
  onChange: (value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onSubmit?: () => void;
}

function MoneyField({
  id,
  label,
  value,
  error = null,
  disabled,
  autoFocus,
  selectOnFocus = false,
  onChange,
  onFocus,
  onBlur,
  onSubmit,
}: MoneyFieldProps) {
  const errorId = `${id}-error`;

  function handleFocus(event: FocusEvent<HTMLInputElement>) {
    if (selectOnFocus) event.currentTarget.select();
    onFocus?.();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!onSubmit || !isSubmitKey(event.nativeEvent)) return;
    event.preventDefault();
    onSubmit();
  }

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
          onFocus={handleFocus}
          onBlur={onBlur}
          onKeyDown={handleKeyDown}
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
