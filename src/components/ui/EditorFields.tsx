import { type ComponentProps, type ReactNode, useId } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

function FormCard({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("rounded-card bg-tile px-4 py-1.5", className)} {...props} />;
}

interface FormSectionProps {
  as?: "h2" | "h3";
  title: string;
  action?: ReactNode;
  children: ReactNode;
}

function FormSection({ as: Heading = "h3", title, action, children }: FormSectionProps) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="grid min-w-0 gap-1">
      <header className="flex min-h-11 items-center justify-between gap-3">
        <Heading id={titleId} className="text-base font-semibold">
          {title}
        </Heading>
        {action}
      </header>
      {children}
    </section>
  );
}

function fieldErrorId(id: string): string {
  return `${id}-error`;
}

const ROW_CLASS_NAME =
  "grid min-h-14 grid-cols-[104px_minmax(0,1fr)] content-center items-center gap-x-4 gap-y-1.5 py-1.5 wide:grid-cols-[148px_minmax(0,1fr)]";
const ROW_LABEL_CLASS_NAME = "flex min-h-11 items-center self-start text-base leading-snug text-text-muted";

interface FormRowProps {
  id: string;
  label: string;
  error?: string | null;
  note?: ReactNode;
  className?: string;
  children: ReactNode;
}

function FormRow({ id, label, error = null, note, className, children }: FormRowProps) {
  return (
    <div className={cn(ROW_CLASS_NAME, className)}>
      <Label htmlFor={id} className={ROW_LABEL_CLASS_NAME}>
        {label}
      </Label>
      {children}
      <RowNotes id={id} error={error} note={note} />
    </div>
  );
}

function FormGroupRow({ id, label, error = null, note, className, children }: FormRowProps) {
  const labelId = `${id}-label`;

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      aria-describedby={error ? fieldErrorId(id) : undefined}
      className={cn(ROW_CLASS_NAME, className)}
    >
      <span id={labelId} className={cn(ROW_LABEL_CLASS_NAME, "font-medium")}>
        {label}
      </span>
      {children}
      <RowNotes id={id} error={error} note={note} />
    </div>
  );
}

function RowNotes({ id, error, note }: Pick<FormRowProps, "id" | "error" | "note">) {
  if (!error && !note) return null;
  return (
    <div className="col-start-2 grid gap-1 pb-1">
      <FieldError id={fieldErrorId(id)} message={error ?? null} />
      {note}
    </div>
  );
}

interface TextRowProps extends Omit<ComponentProps<"input">, "id" | "onChange" | "prefix"> {
  id: string;
  label: string;
  error?: string | null;
  prefix?: string;
  suffix?: string;
  onValueChange: (value: string) => void;
}

function TextRow({ id, label, error = null, prefix, suffix, className, onValueChange, ...props }: TextRowProps) {
  return (
    <FormRow id={id} label={label} error={error}>
      <div className={cn("relative min-w-0", className)}>
        {prefix ? (
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-text-dim">
            {prefix}
          </span>
        ) : null}
        <Input
          id={id}
          autoComplete="off"
          onChange={(event) => onValueChange(event.currentTarget.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? fieldErrorId(id) : undefined}
          className={cn("aria-invalid:border-danger", prefix && "pl-7", suffix && "pr-12")}
          {...props}
        />
        {suffix ? (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-text-dim">{suffix}</span>
        ) : null}
      </div>
    </FormRow>
  );
}

interface SwitchRowProps {
  id: string;
  label: string;
  hint?: string | null;
  checked: boolean;
  disabled?: boolean;
  onCheckedChange: (checked: boolean) => void;
}

function SwitchRow({ id, label, hint = null, checked, disabled, onCheckedChange }: SwitchRowProps) {
  const hintId = `${id}-hint`;

  return (
    <div className="relative flex min-h-14 items-center justify-between gap-4 py-1.5">
      <div className="min-w-0 flex-1">
        <Label
          htmlFor={id}
          className={cn("block cursor-pointer pt-1 text-base leading-snug text-text-muted", !hint && "pb-1")}
        >
          {label}
        </Label>
        {hint ? (
          <p id={hintId} className="text-xs text-text-secondary">
            {hint}
          </p>
        ) : null}
      </div>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        aria-describedby={hint ? hintId : undefined}
        onCheckedChange={onCheckedChange}
      />
    </div>
  );
}

interface ActionRowProps {
  label: ReactNode;
  children: ReactNode;
}

function ActionRow({ label, children }: ActionRowProps) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-4 py-1.5">
      <div className="min-w-0 text-base font-medium leading-snug text-text-muted">{label}</div>
      {children}
    </div>
  );
}

interface CheckOptionProps {
  id: string;
  label: string;
  checked: boolean;
  disabled?: boolean;
  className?: string;
  onCheckedChange: (checked: boolean) => void;
}

function CheckOption({ id, label, checked, disabled, className, onCheckedChange }: CheckOptionProps) {
  return (
    <div className={cn("relative flex min-h-11 min-w-0 items-center gap-2.5", className)}>
      <Checkbox
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={(nextChecked) => onCheckedChange(nextChecked === true)}
      />
      <Label htmlFor={id} className="min-w-0 flex-1 cursor-pointer py-3 text-base font-[450] leading-snug text-text">
        {label}
      </Label>
    </div>
  );
}

function CardNote({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("flex min-h-11 items-center px-4 text-text-dim", className)} {...props} />;
}

export {
  ActionRow,
  CardNote,
  CheckOption,
  fieldErrorId,
  FormCard,
  FormGroupRow,
  FormRow,
  FormSection,
  SwitchRow,
  TextRow,
};
