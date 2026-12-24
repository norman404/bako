import { LayoutGrid } from "lucide-react";

import { categoryAccent } from "@/lib/color";
import { cn } from "@/lib/utils";

interface CategoryMarkProps {
  name?: string;
  color?: string | null;
}

function CategoryMark({ name, color }: CategoryMarkProps) {
  const accent = color ? categoryAccent(color) : null;

  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-6 shrink-0 place-items-center rounded-[7px] text-2xs font-[650] leading-none",
        accent ? null : "bg-border-strong/50 text-text-dim",
      )}
      style={accent ? { backgroundColor: accent.bg, color: accent.text } : undefined}
    >
      {name ? Array.from(name).slice(0, 2).join("") : <LayoutGrid className="size-3.5" />}
    </span>
  );
}

export { CategoryMark };
