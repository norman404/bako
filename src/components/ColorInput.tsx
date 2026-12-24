import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const PRESET_COLORS = [
  "#f38ba8", "#fab387", "#f9e2af", "#a6e3a1", "#94e2d5",
  "#89dceb", "#74c7ec", "#cba6f7", "#f5c2e7", "#eba0ac",
  "#ED8796", "#F5A97F", "#EED49F", "#A6DA95", "#8BD5CA",
  "#91D7E3", "#7DC4E4", "#C6A0F6", "#F5BDE6", "#EE99A0",
  "#6c7086", "#7f849c", "#9399b2", "#B8C0E0", "#CAD3F5",
];

interface ColorInputProps {
  id: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}

function ColorInput({ id, value, placeholder, onChange }: ColorInputProps) {
  const { t } = useTranslation("common");
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="flex items-center gap-2">
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger
          aria-label={t("color.choose")}
          className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-control border border-input bg-pane transition-colors duration-150 hover:border-text-dim"
        >
          <span
            className={cn("size-6 rounded-[7px]", value ? null : "border-[1.5px] border-dashed border-text-dim")}
            style={value ? { backgroundColor: value } : undefined}
          />
        </PopoverTrigger>
        <PopoverContent align="start" className="grid w-auto grid-cols-5 gap-0.5 p-1.5">
          {PRESET_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={t("color.option", { color })}
              aria-pressed={color.toLowerCase() === value.toLowerCase()}
              onClick={() => {
                onChange(color);
                setIsOpen(false);
              }}
              className="grid size-11 cursor-pointer place-items-center rounded-control border-2 border-transparent transition-colors duration-150 hover:bg-border-strong aria-pressed:border-text"
            >
              <span className="size-7 rounded-lg" style={{ backgroundColor: color }} />
            </button>
          ))}
        </PopoverContent>
      </Popover>
      <Input
        id={id}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(event) => onChange(event.currentTarget.value)}
      />
    </div>
  );
}

export { ColorInput };
