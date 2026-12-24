import { useState } from "react";

interface EditorSelection {
  id: string | null;
  session: number;
}

export function useEditorSelection<Item extends { id: string }>(items: readonly Item[], initialItem: Item | null = null) {
  const [selection, setSelection] = useState<EditorSelection | null>(null);
  const selected = selection ? items.find((item) => item.id === selection.id) ?? null : initialItem;

  function open(id: string | null) {
    setSelection((current) => ({ id, session: (current?.session ?? 0) + 1 }));
  }

  return { selected, editorKey: `${selection?.session ?? 0}:${selected?.id ?? "new"}`, open };
}
