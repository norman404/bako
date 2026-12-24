import { useState } from "react";
import { flushSync } from "react-dom";
import { useTranslation } from "react-i18next";

import type { FormErrors, ParsedForm } from "@/lib/form-result";

interface EditorFormOptions<Form, Input> {
  idPrefix: string;
  initialForm: Form;
  parse: (form: Form) => ParsedForm<Input>;
  save: (input: Input) => Promise<void>;
  describeError: (error: unknown) => string;
}

const NO_ERRORS: FormErrors = {};

export function useEditorForm<Form, Input>({
  idPrefix,
  initialForm,
  parse,
  save,
  describeError,
}: EditorFormOptions<Form, Input>) {
  const { t } = useTranslation();
  const [form, setForm] = useState(initialForm);
  const [wasChecked, setWasChecked] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const checked = wasChecked ? parse(form) : null;
  const errors = checked && !checked.success ? checked.errors : NO_ERRORS;

  function patch(changes: Partial<Form>) {
    setForm((current) => ({ ...current, ...changes }));
  }

  function errorOf(field: string): string | null {
    return field in errors ? t(errors[field]) : null;
  }

  async function attempt(action: () => Promise<void>) {
    setSaveError(null);
    try {
      await action();
    } catch (error) {
      setSaveError(describeError(error));
    }
  }

  function validate(): Input | null {
    const parsed = parse(form);
    if (parsed.success) return parsed.input;

    flushSync(() => setWasChecked(true));
    document.getElementById(`${idPrefix}-${Object.keys(parsed.errors)[0]}`)?.focus();
    return null;
  }

  async function submit() {
    const input = validate();
    if (input !== null) await attempt(() => save(input));
  }

  return { form, patch, errorOf, saveError, attempt, validate, submit };
}
