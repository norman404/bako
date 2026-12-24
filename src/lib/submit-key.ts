type SubmitKeyEvent = Pick<KeyboardEvent, "key" | "repeat" | "isComposing">;

export function isSubmitKey({ key, repeat, isComposing }: SubmitKeyEvent): boolean {
  return key === "Enter" && !repeat && !isComposing;
}
