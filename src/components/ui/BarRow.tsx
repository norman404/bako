import type { ReactNode } from "react";

interface BarRowProps {
  leading?: ReactNode;
  label: string;
  share: number;
  units?: string;
  percentage?: number;
  amount: string;
}

function BarRow({ leading, label, share, units, percentage, amount }: BarRowProps) {
  return (
    <li className="flex min-h-9.5 items-center gap-3">
      {leading}
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere] @md:max-w-44">{label}</span>{" "}
      <span aria-hidden="true" className="hidden min-w-0 flex-[1.2] @md:block">
        <span className="block h-2 min-w-1 rounded-r-[4px] bg-text-dim" style={{ width: `${share * 100}%` }} />
      </span>
      {units ? <span className="min-w-14 shrink-0 text-right text-sm text-text-secondary">{units} </span> : null}
      {percentage === undefined ? null : (
        <span className="min-w-9 shrink-0 text-right text-sm text-text-secondary">{Math.round(percentage * 100)}% </span>
      )}
      <span className="min-w-21 shrink-0 text-right font-semibold">{amount}</span>
    </li>
  );
}

export { BarRow };
