import { cn } from "@/lib/utils";

interface HeadlineAmountProps {
  label: string;
  value: string;
  className?: string;
}

function HeadlineAmount({ label, value, className }: HeadlineAmountProps) {
  return (
    <p className={cn("grid gap-1", className)}>
      <span className="text-text-secondary">{label}</span>{" "}
      <span className="text-display-lg font-[640] leading-none tracking-[-0.035em]">{value}</span>
    </p>
  );
}

export { HeadlineAmount };
