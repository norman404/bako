import { useState } from "react";

import { MoneyField } from "@/components/ui/MoneyField";
import { parseProductPriceInput } from "@/modules/menu";

interface CashFieldProps {
  id: string;
  label: string;
  value: string;
  error?: string | null;
  disabled?: boolean;
  autoFocus?: boolean;
  onChange: (value: string) => void;
}

function formatWithCents(value: string): string {
  const cents = parseProductPriceInput(value);
  return cents === null ? value : (cents / 100).toFixed(2);
}

function CashField({ value, ...props }: CashFieldProps) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <MoneyField
      {...props}
      value={isFocused || value.length === 0 ? value : formatWithCents(value)}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
    />
  );
}

export { CashField };
