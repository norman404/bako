import * as SelectPrimitive from "@radix-ui/react-select";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel } from "@/components/ui/select";

interface AddMenuOption {
  value: string;
  label: string;
  detail?: string;
}

interface AddMenuGroup {
  label?: string;
  options: AddMenuOption[];
}

interface AddMenuProps {
  id: string;
  label: string;
  groups: AddMenuGroup[];
  describedBy?: string;
  onAdd: (value: string) => void;
}

function AddMenu({ id, label, groups, describedBy, onAdd }: AddMenuProps) {
  const filledGroups = groups.filter((group) => group.options.length > 0);

  return (
    <Select value="" onValueChange={onAdd}>
      <SelectPrimitive.Trigger
        asChild
        id={id}
        aria-label={label}
        aria-describedby={describedBy}
        disabled={filledGroups.length === 0}
      >
        <Button variant="ghost" size="medium" className="-mr-3 px-3">
          <Plus className="size-[18px]" aria-hidden="true" />
          {label}
        </Button>
      </SelectPrimitive.Trigger>
      <SelectContent align="end" className="w-75">
        {filledGroups.map((group, index) => (
          <SelectGroup key={group.label ?? index}>
            {group.label ? <SelectLabel>{group.label}</SelectLabel> : null}
            {group.options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label} {option.detail ? <span className="text-text-dim">{option.detail}</span> : null}
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}

export { AddMenu };
export type { AddMenuGroup };
