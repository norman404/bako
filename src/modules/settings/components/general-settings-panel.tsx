import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { FormCard, FormRow } from "@/components/ui/EditorFields";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { requestSettingsOperation } from "../settings-window-client";
import { SETTINGS_RPC_OPERATION, SHIFT_LIST_ORDER } from "../settings-window-protocol";
import { useSettingsWindowStore } from "../settings-window-store";
import { SettingsPane } from "./SettingsPane";

export function GeneralSettingsPanel() {
  const { t } = useTranslation("settings");
  const snapshot = useSettingsWindowStore((state) => state.snapshot);
  const [isUpdatingListOrder, setIsUpdatingListOrder] = useState(false);

  if (!snapshot) return null;

  async function updateRegionalSettings(locale: string, currency: string) {
    try {
      const updated = await requestSettingsOperation(SETTINGS_RPC_OPERATION.UPDATE_REGIONAL, { locale, currency });
      useSettingsWindowStore.getState().applySnapshot(updated);
      toast.success(t("system.saveSuccess"));
    } catch {
      toast.error(t("system.saveError"));
    }
  }

  async function updateShiftListOrder(order: string) {
    if (order !== SHIFT_LIST_ORDER.ASCENDING && order !== SHIFT_LIST_ORDER.DESCENDING) return;

    setIsUpdatingListOrder(true);
    try {
      const updated = await requestSettingsOperation(SETTINGS_RPC_OPERATION.UPDATE_SHIFT_LIST_ORDER, {
        shiftListOrder: order,
      });
      useSettingsWindowStore.getState().applySnapshot(updated);
      toast.success(t("system.listOrderSaveSuccess"));
    } catch {
      toast.error(t("system.listOrderSaveError"));
    } finally {
      setIsUpdatingListOrder(false);
    }
  }

  return (
    <SettingsPane title={t("sections.general")}>
      <FormCard>
        <SelectRow
          id="settings-locale"
          label={t("system.localeLabel")}
          value={snapshot.locale}
          options={[
            { value: "es-MX", label: t("locales.esMX") },
            { value: "en-US", label: t("locales.enUS") },
          ]}
          onSelect={(locale) => void updateRegionalSettings(locale, snapshot.currency)}
        />
        <SelectRow
          id="settings-currency"
          label={t("system.currencyLabel")}
          value={snapshot.currency}
          options={[
            { value: "MXN", label: t("currencies.mxn") },
            { value: "USD", label: t("currencies.usd") },
          ]}
          onSelect={(currency) => void updateRegionalSettings(snapshot.locale, currency)}
        />
        <SelectRow
          id="settings-shift-list-order"
          label={t("system.listOrderLabel")}
          value={snapshot.shiftListOrder}
          disabled={isUpdatingListOrder}
          options={[
            { value: SHIFT_LIST_ORDER.DESCENDING, label: t("system.listOrderDescending") },
            { value: SHIFT_LIST_ORDER.ASCENDING, label: t("system.listOrderAscending") },
          ]}
          onSelect={(order) => void updateShiftListOrder(order)}
        />
      </FormCard>
    </SettingsPane>
  );
}

interface SelectOption {
  value: string;
  label: string;
}

interface SelectRowProps {
  id: string;
  label: string;
  value: string;
  options: SelectOption[];
  disabled?: boolean;
  onSelect: (value: string) => void;
}

function SelectRow({ id, label, value, options, disabled, onSelect }: SelectRowProps) {
  return (
    <FormRow
      id={id}
      label={label}
      className="grid-cols-[minmax(0,1fr)_280px] wide:grid-cols-[minmax(0,1fr)_300px]"
    >
      <Select value={value} disabled={disabled} onValueChange={onSelect}>
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FormRow>
  );
}
