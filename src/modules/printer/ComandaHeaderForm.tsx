import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  requestSettingsOperation,
  SETTINGS_RPC_OPERATION,
  useSettingsWindowStore,
} from "@/modules/settings/settings-window-entry";

export function ComandaHeaderForm() {
  const { t } = useTranslation("settings");
  const savedText = useSettingsWindowStore((state) => state.snapshot?.comandaHeaderText) ?? "";
  const [text, setText] = useState(savedText);
  const [isSaving, setIsSaving] = useState(false);
  const nextText = text.trim();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    try {
      const snapshot = await requestSettingsOperation(SETTINGS_RPC_OPERATION.UPDATE_COMANDA_HEADER, {
        text: nextText || null,
      });
      useSettingsWindowStore.getState().applySnapshot(snapshot);
      toast.success(t("settings:printer.comandaHeaderSaved"));
    } catch {
      toast.error(t("settings:printer.comandaHeaderError"));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2.5 gap-y-1.5"
    >
      <Label htmlFor="comanda-header-text" className="col-span-2 leading-snug">
        {t("settings:printer.comandaHeaderTitle")}
      </Label>
      <Input
        id="comanda-header-text"
        value={text}
        autoComplete="off"
        placeholder={t("settings:printer.comandaHeaderPlaceholder")}
        onChange={(event) => setText(event.currentTarget.value)}
      />
      <Button
        type="submit"
        variant="secondary"
        size="medium"
        aria-label={t("settings:printer.comandaHeaderSaveLabel")}
        disabled={isSaving || nextText === savedText}
      >
        {t("settings:printer.comandaHeaderSaveButton")}
      </Button>
    </form>
  );
}
