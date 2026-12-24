import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardNote, CheckOption, fieldErrorId, FormCard, FormSection } from "@/components/ui/EditorFields";
import { FieldError } from "@/components/ui/FieldError";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/input";
import { formatPosCurrency } from "@/lib/currency";

import {
  EMPTY_MODIFIER_OPTION,
  moveItem,
  updateOption,
  type ModifierGroupForm,
  type ModifierOptionForm,
} from "../lib/modifier-group-form";
import { parseProductPriceInput } from "../lib/product-price";

interface OptionsEditorProps {
  form: ModifierGroupForm;
  errorOf: (field: string) => string | null;
  onChange: (options: ModifierOptionForm[]) => void;
}

function OptionsEditor({ form, errorOf, onChange }: OptionsEditorProps) {
  const { t } = useTranslation("catalog");
  const [openKey, setOpenKey] = useState<string | null>(null);
  const { options } = form;
  const error = errorOf("options");

  function addOption() {
    const key = crypto.randomUUID();
    onChange([...options, { ...EMPTY_MODIFIER_OPTION, key }]);
    setOpenKey(key);
  }

  return (
    <FormSection
      title={t("modifiers.options")}
      action={
        <Button
          id="modifier-options"
          variant="ghost"
          size="medium"
          className="-mr-3 px-3"
          aria-describedby={error ? fieldErrorId("modifier-options") : undefined}
          onClick={addOption}
        >
          <Plus className="size-[18px]" aria-hidden="true" />
          {t("modifiers.addOption")}
        </Button>
      }
    >
      {options.length > 0 ? (
        <ul className="grid gap-0.5">
          {options.map((option, index) => {
            const optionError = errorOf(`option-${index}`);
            return (
              <li key={option.key}>
                {option.key === openKey || optionError ? (
                  <OpenOption
                    id={`modifier-option-${index}`}
                    option={option}
                    error={optionError}
                    isFirst={index === 0}
                    isLast={index === options.length - 1}
                    onChange={(changes) => onChange(updateOption(form, index, changes))}
                    onMove={(offset) => onChange(moveItem(options, index, index + offset))}
                    onRemove={() => onChange(options.filter((candidate) => candidate.key !== option.key))}
                  />
                ) : (
                  <ClosedOption option={option} onOpen={() => setOpenKey(option.key)} />
                )}
              </li>
            );
          })}
        </ul>
      ) : error ? (
        <div className="flex min-h-11 items-center px-4">
          <FieldError id={fieldErrorId("modifier-options")} message={error} />
        </div>
      ) : (
        <CardNote>{t("modifiers.noOptions")}</CardNote>
      )}
    </FormSection>
  );
}

interface ClosedOptionProps {
  option: ModifierOptionForm;
  onOpen: () => void;
}

function ClosedOption({ option, onOpen }: ClosedOptionProps) {
  const { t } = useTranslation("catalog");
  const price = parseProductPriceInput(option.price) ?? 0;

  return (
    <button
      type="button"
      aria-expanded={false}
      onClick={onOpen}
      className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-lg px-4 text-left transition-colors duration-150 hover:bg-hover"
    >
      <span className="min-w-0 flex-1 font-medium [overflow-wrap:anywhere]">{option.name || t("modifiers.unnamed")}</span>{" "}
      {option.isDefault ? <Badge variant="secondary">{t("modifiers.isDefault")}</Badge> : null}{" "}
      <span className="text-text-secondary">{price > 0 ? `+${formatPosCurrency(price)}` : t("modifiers.free")}</span>
      <ChevronDown className="size-4 shrink-0 text-text-dim" aria-hidden="true" />
    </button>
  );
}

interface OpenOptionProps {
  id: string;
  option: ModifierOptionForm;
  error: string | null;
  isFirst: boolean;
  isLast: boolean;
  onChange: (changes: Partial<ModifierOptionForm>) => void;
  onMove: (offset: -1 | 1) => void;
  onRemove: () => void;
}

function OpenOption({ id, option, error, isFirst, isLast, onChange, onMove, onRemove }: OpenOptionProps) {
  const { t } = useTranslation("catalog");
  const priceId = `${id}-price`;

  return (
    <FormCard className="my-0.5 pb-1.5 pt-3">
      <div className="grid grid-cols-[minmax(0,1fr)_132px] items-start gap-3">
        <FormField label={t("name")} htmlFor={id}>
          <Input
            id={id}
            autoFocus
            autoComplete="off"
            aria-label={t("modifiers.optionName")}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? fieldErrorId(id) : undefined}
            value={option.name}
            onChange={(event) => onChange({ name: event.currentTarget.value })}
            className="aria-invalid:border-danger"
          />
          <FieldError id={fieldErrorId(id)} message={error} />
        </FormField>
        <FormField label={t("modifiers.optionPrice")} htmlFor={priceId}>
          <div className="relative">
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-text-dim">
              $
            </span>
            <Input
              id={priceId}
              autoComplete="off"
              inputMode="decimal"
              placeholder="0.00"
              value={option.price}
              onChange={(event) => onChange({ price: event.currentTarget.value })}
              className="pl-7"
            />
          </div>
        </FormField>
      </div>
      <div className="mt-1.5 flex items-center">
        <CheckOption
          id={`${id}-default`}
          label={t("modifiers.isDefault")}
          checked={option.isDefault}
          onCheckedChange={(isDefault) => onChange({ isDefault })}
          className="mr-auto"
        />
        <Button variant="ghost" size="icon" aria-label={t("modifiers.moveOptionUp")} disabled={isFirst} onClick={() => onMove(-1)}>
          <ArrowUp className="size-[18px]" aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="icon" aria-label={t("modifiers.moveOptionDown")} disabled={isLast} onClick={() => onMove(1)}>
          <ArrowDown className="size-[18px]" aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="icon" aria-label={t("modifiers.removeOption")} onClick={onRemove} className="-mr-3">
          <Trash2 className="size-[18px]" aria-hidden="true" />
        </Button>
      </div>
    </FormCard>
  );
}

export { OptionsEditor };
