export type FormErrors = Readonly<Record<string, string>>;

export type ParsedForm<Input> = { success: true; input: Input } | { success: false; errors: FormErrors };

export function compactErrors(candidates: Record<string, string | false>): FormErrors {
  return Object.fromEntries(
    Object.entries(candidates).filter((entry): entry is [string, string] => entry[1] !== false),
  );
}

export function hasErrors(errors: FormErrors): boolean {
  return Object.keys(errors).length > 0;
}
