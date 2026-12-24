import { formatPosCurrency, formatWholePosCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";

import { chartScale } from "./sales-chart";

const MAX_LABELS = 24;

export interface ChartBar {
  id: string;
  sales: number;
  shortLabel: string;
  longLabel: string;
}

interface SalesBarChartProps {
  bars: ChartBar[];
  caption: string;
  labelHeader: string;
  salesHeader: string;
}

function toPercent(sales: number, top: number): string {
  return `${(sales / top) * 100}%`;
}

export function SalesBarChart({ bars, caption, labelHeader, salesHeader }: SalesBarChartProps) {
  const highestSales = Math.max(...bars.map((bar) => bar.sales));
  const { top, ticks } = chartScale(highestSales);
  const labelEvery = Math.ceil(bars.length / MAX_LABELS);

  return (
    <figure className="m-0 text-xs text-text-dim">
      <div aria-hidden="true" className="relative ml-16 mt-5 h-72 short:h-42">
        {ticks.map((tick) => (
          <div
            key={tick}
            className={cn("absolute inset-x-0 h-px", tick === 0 ? "bg-input" : "bg-fill")}
            style={{ bottom: toPercent(tick, top) }}
          >
            <span className="absolute right-full top-0 mr-2.5 -translate-y-1/2">{formatWholePosCurrency(tick)}</span>
          </div>
        ))}
        <ol className="absolute inset-0 flex">
          {bars.map((bar, index) => (
            <li key={bar.id} className="group relative flex min-w-0 flex-1 justify-center">
              <span
                className={cn(
                  "absolute bottom-0 w-[min(24px,68%)] rounded-t-[4px] transition-colors duration-150 group-hover:bg-primary",
                  bar.sales === highestSales ? "bg-primary" : "bg-input",
                )}
                style={{ height: toPercent(bar.sales, top) }}
              />
              {bar.sales === highestSales ? (
                <span
                  className="absolute mb-1.5 whitespace-nowrap text-sm font-semibold text-text group-hover:invisible"
                  style={{ bottom: toPercent(bar.sales, top) }}
                >
                  {formatWholePosCurrency(bar.sales)}
                </span>
              ) : null}
              <span
                className={cn(
                  "pointer-events-none absolute z-10 mb-2 hidden whitespace-nowrap rounded-control border border-border-strong bg-pane px-3 py-2 text-text-secondary shadow-raised group-hover:grid",
                  index < 2 && "left-0",
                  index >= bars.length - 2 && index >= 2 && "right-0",
                )}
                style={{ bottom: toPercent(bar.sales, top) }}
              >
                <span className="text-sm font-semibold text-text">{formatPosCurrency(bar.sales)}</span>
                {bar.longLabel}
              </span>
              {index % labelEvery === 0 ? (
                <span className="absolute top-full mt-2.5 whitespace-nowrap">{bar.shortLabel}</span>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
      <div className="h-8" />
      <table className="sr-only">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{labelHeader}</th>
            <th scope="col">{salesHeader}</th>
          </tr>
        </thead>
        <tbody>
          {bars.map((bar) => (
            <tr key={bar.id}>
              <th scope="row">{bar.longLabel}</th>
              <td>{formatPosCurrency(bar.sales)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
