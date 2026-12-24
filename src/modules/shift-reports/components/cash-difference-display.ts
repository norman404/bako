import type { ResultTone } from "@/components/ui/ResultBox";
import { CASH_DIFFERENCE, type CashDifferenceStatus } from "../lib/shift-cash";

interface CashDifferenceDisplay {
  labelKey: string;
  tone: Exclude<ResultTone, "neutral">;
}

export const CASH_DIFFERENCE_DISPLAY = {
  [CASH_DIFFERENCE.BALANCED]: { labelKey: "cashDifferenceZero", tone: "success" },
  [CASH_DIFFERENCE.OVER]: { labelKey: "cashDifferencePositive", tone: "warning" },
  [CASH_DIFFERENCE.SHORT]: { labelKey: "cashDifferenceNegative", tone: "danger" },
} satisfies Record<CashDifferenceStatus, CashDifferenceDisplay>;
