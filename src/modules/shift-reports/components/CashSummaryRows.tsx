import { useTranslation } from "react-i18next";

import { AmountRow } from "@/components/ui/AmountList";
import { formatPosCurrency, formatSignedPosCurrency } from "@/lib/currency";
import { getSignedAmount } from "../lib/shift-cash";
import type { CashMovement, ShiftReport } from "../shift";

interface CashSummaryRowsProps {
  report: ShiftReport;
  showMovements?: boolean;
}

function CashSummaryRows({ report, showMovements = false }: CashSummaryRowsProps) {
  const { t } = useTranslation("shift");
  const movements = showMovements ? report.cashMovements : [];

  return (
    <>
      <AmountRow label={t("cashSummaryOpening")} value={formatPosCurrency(report.openingCash)} />
      <AmountRow label={t("cashSummarySales")} value={formatSignedPosCurrency(report.cashTotal)} />
      <AmountRow label={t("cashSummaryIncome")} value={formatSignedPosCurrency(report.cashMovementsIn)} />
      <MovementRows movements={movements.filter((movement) => movement.type === "income")} />
      <AmountRow label={t("cashSummaryExpense")} value={formatSignedPosCurrency(-report.cashMovementsOut)} />
      <MovementRows movements={movements.filter((movement) => movement.type === "expense")} />
    </>
  );
}

function MovementRows({ movements }: { movements: CashMovement[] }) {
  return movements.map((movement) => (
    <AmountRow
      key={movement.id}
      variant="detail"
      label={movement.reason}
      value={formatSignedPosCurrency(getSignedAmount(movement))}
    />
  ));
}

export { CashSummaryRows };
