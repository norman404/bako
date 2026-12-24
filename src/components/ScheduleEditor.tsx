import { Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { fieldErrorId, FormCard, FormSection, TextRow } from "@/components/ui/EditorFields";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  describeScheduleWindow,
  SCHEDULE_UNTIL_FIELD,
  scheduleWindowField,
  type ScheduleWindowForm,
  type WeeklyScheduleForm,
} from "@/lib/weekly-schedule";

const WEEKDAYS_FROM_MONDAY = [1, 2, 3, 4, 5, 6, 0];
const NEW_WINDOW: ScheduleWindowForm = { days: [1, 2, 3, 4, 5], start: "14:00", end: "18:00" };

interface ScheduleEditorProps {
  idPrefix: string;
  value: WeeklyScheduleForm;
  errorOf: (field: string) => string | null;
  onChange: (value: WeeklyScheduleForm) => void;
}

export function ScheduleEditor({ idPrefix, value, errorOf, onChange }: ScheduleEditorProps) {
  const { t } = useTranslation("common");

  function setWindows(windows: ScheduleWindowForm[]) {
    onChange({ ...value, windows });
  }

  return (
    <FormSection
      title={t("schedule.title")}
      action={
        <Button variant="ghost" size="medium" className="-mr-3 px-3" onClick={() => setWindows([...value.windows, NEW_WINDOW])}>
          <Plus className="size-[18px]" aria-hidden="true" />
          {t("schedule.addWindow")}
        </Button>
      }
    >
      <div className="grid gap-2">
        {value.windows.map((window, index) => (
          <ScheduleWindowCard
            key={index}
            id={`${idPrefix}-${scheduleWindowField(index)}`}
            window={window}
            error={errorOf(scheduleWindowField(index))}
            onChange={(changes) =>
              setWindows(value.windows.map((item, current) => (current === index ? { ...item, ...changes } : item)))
            }
            onRemove={
              value.windows.length > 1
                ? () => setWindows(value.windows.filter((_, current) => current !== index))
                : null
            }
          />
        ))}
        <FormCard className="grid gap-x-6 wide:grid-cols-2">
          <TextRow
            id={`${idPrefix}-schedule-from`}
            type="date"
            label={t("schedule.validFrom")}
            value={value.validFrom}
            onValueChange={(validFrom) => onChange({ ...value, validFrom })}
            className="max-w-44"
          />
          <TextRow
            id={`${idPrefix}-${SCHEDULE_UNTIL_FIELD}`}
            type="date"
            label={t("schedule.validUntil")}
            value={value.validUntil}
            error={errorOf(SCHEDULE_UNTIL_FIELD)}
            onValueChange={(validUntil) => onChange({ ...value, validUntil })}
            className="max-w-44"
          />
        </FormCard>
      </div>
    </FormSection>
  );
}

interface ScheduleWindowCardProps {
  id: string;
  window: ScheduleWindowForm;
  error: string | null;
  onChange: (changes: Partial<ScheduleWindowForm>) => void;
  onRemove: (() => void) | null;
}

function toggleDay(days: number[], day: number): number[] {
  return days.includes(day) ? days.filter((current) => current !== day) : [...days, day];
}

function ScheduleWindowCard({ id, window, error, onChange, onRemove }: ScheduleWindowCardProps) {
  const { t } = useTranslation("common");
  const note = describeScheduleWindow(window);

  return (
    <FormCard className="flex flex-wrap items-center gap-x-4 gap-y-2.5 py-3">
      <div
        role="group"
        aria-label={t("schedule.daysLabel")}
        className="grid flex-[1_1_320px] grid-cols-7 gap-0.5 rounded-xl bg-pane p-[3px]"
      >
        {WEEKDAYS_FROM_MONDAY.map((day) => {
          const isSelected = window.days.includes(day);
          return (
            <button
              key={day}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onChange({ days: toggleDay(window.days, day) })}
              className={cn(
                "h-11 min-w-0 cursor-pointer rounded-lg border text-sm transition-colors duration-150 wide:text-base",
                isSelected
                  ? "border-input bg-border-strong font-semibold text-text"
                  : "border-transparent font-medium text-text-secondary hover:bg-hover hover:text-text",
              )}
            >
              {t(`schedule.weekdays.${day}`)}
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-2 text-text-secondary">
        <Input
          id={id}
          type="time"
          aria-label={t("schedule.startLabel")}
          aria-describedby={error ? fieldErrorId(id) : undefined}
          value={window.start}
          onChange={(event) => onChange({ start: event.currentTarget.value })}
          className="w-36"
        />
        <span>{t("schedule.until")}</span>
        <Input
          type="time"
          aria-label={t("schedule.endLabel")}
          aria-describedby={error ? fieldErrorId(id) : undefined}
          value={window.end}
          onChange={(event) => onChange({ end: event.currentTarget.value })}
          className="w-36"
        />
      </div>
      {onRemove ? (
        <Button variant="ghost" size="icon" aria-label={t("schedule.removeWindow")} onClick={onRemove} className="-mr-3 ml-auto">
          <Trash2 className="size-[18px]" aria-hidden="true" />
        </Button>
      ) : null}
      {note ? <p className="basis-full text-sm text-text-secondary">{t(note)}</p> : null}
      {error ? (
        <div className="basis-full">
          <FieldError id={fieldErrorId(id)} message={error} />
        </div>
      ) : null}
    </FormCard>
  );
}
