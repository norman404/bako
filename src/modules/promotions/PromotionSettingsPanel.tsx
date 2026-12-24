import { BadgePercent, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { ScheduleEditor } from "@/components/ScheduleEditor";
import { AddMenu } from "@/components/ui/AddMenu";
import {
  CardNote,
  fieldErrorId,
  FormCard,
  FormGroupRow,
  FormSection,
  SwitchRow,
  TextRow,
} from "@/components/ui/EditorFields";
import { EditorPane } from "@/components/ui/EditorPane";
import { FieldError } from "@/components/ui/FieldError";
import { DetailPlaceholder, ListDetail, ListPane, ListRow } from "@/components/ui/ListDetail";
import { NewButton } from "@/components/ui/NewButton";
import { PartRow } from "@/components/ui/PartRow";
import { RemoveAction } from "@/components/ui/RemoveAction";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Stepper } from "@/components/ui/Stepper";
import { Switch } from "@/components/ui/switch";
import { formatPosCurrency } from "@/lib/currency";
import { useEditorForm } from "@/lib/use-editor-form";
import { useEditorSelection } from "@/lib/use-editor-selection";
import { isScheduleActive } from "@/lib/weekly-schedule";
import { CategoryMark, PRODUCT_KIND, useCategories, useProducts } from "@/modules/menu";

import {
  emptyPromotionForm,
  parsePromotionForm,
  promotionToForm,
  TARGET_KIND,
  type PromotionForm,
  type TargetForm,
  type TargetKind,
} from "./promotion-editor";
import { PROMOTION_ERROR_CODE, PromotionError } from "./promotion-form";
import { PROMOTION_TYPE, type Promotion, type PromotionType } from "./types";
import { useArchivePromotion, usePromotions, useSavePromotion, useTogglePromotion } from "./use-promotions";

const MAX_QUANTITY = 99;

function promotionErrorKey(error: unknown): string {
  return `promotions:errors.${error instanceof PromotionError ? error.code : PROMOTION_ERROR_CODE.DB_ERROR}`;
}

export function PromotionSettingsPanel() {
  const { t } = useTranslation("promotions");
  const promotionsQuery = usePromotions();
  const togglePromotion = useTogglePromotion();
  const promotions = promotionsQuery.data ?? [];
  const { selected, editorKey, open } = useEditorSelection(promotions);
  const now = new Date();

  return (
    <ListDetail>
      <ListPane
        title={t("title")}
        action={<NewButton text={t("new")} label={t("newTitle")} onClick={() => open(null)} />}
        query={promotionsQuery}
        empty={promotions.length > 0 ? null : { icon: BadgePercent, message: t("empty") }}
      >
        {promotions.map((promotion) => (
          <ListRow
            key={promotion.id}
            isSelected={promotion.id === selected?.id}
            title={promotion.name}
            detail={<PromotionSummary promotion={promotion} now={now} />}
            actions={
              <Switch
                className="mr-3"
                checked={promotion.isActive}
                aria-label={t("rowActiveLabel", { name: promotion.name })}
                onCheckedChange={(isActive) =>
                  togglePromotion.mutate(
                    { id: promotion.id, isActive },
                    { onError: (error) => toast.error(t(promotionErrorKey(error))) },
                  )
                }
              />
            }
            onSelect={() => open(promotion.id)}
          />
        ))}
      </ListPane>
      {promotionsQuery.data ? (
        <PromotionEditor key={editorKey} promotion={selected} onDone={() => open(null)} />
      ) : (
        <DetailPlaceholder />
      )}
    </ListDetail>
  );
}

function PromotionSummary({ promotion, now }: { promotion: Promotion; now: Date }) {
  const { t } = useTranslation("promotions");
  const isRunning = promotion.isActive && isScheduleActive(promotion.schedule, now);
  const status = isRunning ? "status.runningNow" : promotion.isActive ? "status.scheduled" : "status.paused";

  return (
    <span className="flex flex-wrap gap-x-2.5">
      <span>
        {promotion.type === PROMOTION_TYPE.NXM
          ? t("summary.nxm", { buy: promotion.buyQuantity, pay: promotion.payQuantity })
          : t("summary.bundle", { price: formatPosCurrency(promotion.bundlePrice ?? 0) })}
      </span>{" "}
      <span className={isRunning ? "text-success" : undefined}>{t(status)}</span>
    </span>
  );
}

interface PromotionEditorProps {
  promotion: Promotion | null;
  onDone: () => void;
}

function PromotionEditor({ promotion, onDone }: PromotionEditorProps) {
  const { t } = useTranslation(["promotions", "common"]);
  const savePromotion = useSavePromotion();
  const archivePromotion = useArchivePromotion();

  const { form, patch, errorOf, saveError, attempt, submit } = useEditorForm({
    idPrefix: "promotion",
    initialForm: promotion ? promotionToForm(promotion) : emptyPromotionForm(),
    parse: parsePromotionForm,
    save: async (input) => {
      await savePromotion.mutateAsync({ id: promotion?.id ?? null, input });
      onDone();
    },
    describeError: (error) => t(promotionErrorKey(error)),
  });
  const isBundle = form.type === PROMOTION_TYPE.BUNDLE;

  return (
    <EditorPane
      title={promotion?.name ?? t("newTitle")}
      submitLabel={t(promotion ? "saveButton" : "createButton")}
      isSaving={savePromotion.isPending}
      error={saveError}
      onSubmit={submit}
      removeAction={
        promotion ? (
          <RemoveAction
            icon={Trash2}
            label={t("deleteButton")}
            title={t("deleteTitle", { name: promotion.name })}
            description={t("deleteDescription")}
            isPending={archivePromotion.isPending}
            onConfirm={() =>
              attempt(async () => {
                await archivePromotion.mutateAsync(promotion.id);
                onDone();
              })
            }
          />
        ) : null
      }
    >
      <FormCard>
        <TextRow
          id="promotion-name"
          label={t("nameLabel")}
          value={form.name}
          error={errorOf("name")}
          onValueChange={(name) => patch({ name })}
        />
        <FormGroupRow id="promotion-type" label={t("typeLabel")}>
          <SegmentedControl
            ariaLabel={t("typeAriaLabel")}
            activeValue={form.type}
            onSelect={(type) => patch({ type: type as PromotionType })}
            options={[
              { value: PROMOTION_TYPE.NXM, label: t("types.nxm") },
              { value: PROMOTION_TYPE.BUNDLE, label: t("types.bundle") },
            ]}
          />
        </FormGroupRow>
        {isBundle ? (
          <TextRow
            id="promotion-price"
            label={t("bundlePriceLabel")}
            prefix="$"
            placeholder="0.00"
            inputMode="decimal"
            value={form.bundlePrice}
            error={errorOf("price")}
            onValueChange={(bundlePrice) => patch({ bundlePrice })}
            className="max-w-40"
          />
        ) : (
          <NxmFields form={form} payError={errorOf("pay")} onChange={patch} />
        )}
        <SwitchRow
          id="promotion-active"
          label={t("activeLabel")}
          checked={form.isActive}
          onCheckedChange={(isActive) => patch({ isActive })}
        />
      </FormCard>

      <TargetFields
        isBundle={isBundle}
        targets={form.targets}
        error={errorOf("targets")}
        onChange={(targets) => patch({ targets })}
      />

      <ScheduleEditor
        idPrefix="promotion"
        value={form.schedule}
        errorOf={errorOf}
        onChange={(schedule) => patch({ schedule })}
      />
    </EditorPane>
  );
}

interface NxmFieldsProps {
  form: PromotionForm;
  payError: string | null;
  onChange: (changes: Partial<PromotionForm>) => void;
}

function NxmFields({ form, payError, onChange }: NxmFieldsProps) {
  const { t } = useTranslation(["promotions", "common"]);

  return (
    <div className="grid items-start gap-x-6 wide:grid-cols-2">
      <FormGroupRow id="promotion-buy" label={t("buyLabel")}>
        <Stepper
          value={form.buyQuantity}
          min={2}
          max={MAX_QUANTITY}
          decreaseLabel={t("common:decrease", { name: t("buyLabel") })}
          increaseLabel={t("common:increase", { name: t("buyLabel") })}
          onDecrease={() => onChange({ buyQuantity: form.buyQuantity - 1 })}
          onIncrease={() => onChange({ buyQuantity: form.buyQuantity + 1 })}
          className="justify-self-start"
        />
      </FormGroupRow>
      <FormGroupRow id="promotion-pay" label={t("payLabel")} error={payError}>
        <Stepper
          id="promotion-pay"
          value={form.payQuantity}
          min={1}
          max={MAX_QUANTITY}
          decreaseLabel={t("common:decrease", { name: t("payLabel") })}
          increaseLabel={t("common:increase", { name: t("payLabel") })}
          onDecrease={() => onChange({ payQuantity: form.payQuantity - 1 })}
          onIncrease={() => onChange({ payQuantity: form.payQuantity + 1 })}
          className="justify-self-start"
        />
      </FormGroupRow>
    </div>
  );
}

interface TargetFieldsProps {
  isBundle: boolean;
  targets: TargetForm[];
  error: string | null;
  onChange: (targets: TargetForm[]) => void;
}

function toTargetValue(kind: TargetKind, refId: string): string {
  return `${kind}:${refId}`;
}

function fromTargetValue(value: string): Pick<TargetForm, "kind" | "refId"> {
  const separator = value.indexOf(":");
  const isProduct = value.slice(0, separator) === TARGET_KIND.PRODUCT;
  return {
    kind: isProduct ? TARGET_KIND.PRODUCT : TARGET_KIND.CATEGORY,
    refId: value.slice(separator + 1),
  };
}

function TargetFields({ isBundle, targets, error, onChange }: TargetFieldsProps) {
  const { t } = useTranslation("promotions");
  const { data: products = [] } = useProducts();
  const { data: categories = [] } = useCategories();
  const productById = new Map(products.map((product) => [product.id, product]));
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const takenValues = new Set(targets.map((target) => toTargetValue(target.kind, target.refId)));

  function describeTarget({ kind, refId }: TargetForm) {
    if (kind === TARGET_KIND.CATEGORY) {
      const category = categoryById.get(refId);
      return { name: t("targets.anyInCategory", { name: category?.name ?? t("targets.missing") }), category };
    }
    const product = productById.get(refId);
    return { name: product?.name ?? t("targets.missing"), category: categoryById.get(product?.categoryId ?? "") };
  }

  const groups = [
    {
      label: t("targets.products"),
      options: products
        .filter((product) => product.kind === PRODUCT_KIND.STANDARD)
        .map((product) => ({ value: toTargetValue(TARGET_KIND.PRODUCT, product.id), label: product.name })),
    },
    {
      label: t("targets.categories"),
      options: categories.map((category) => ({
        value: toTargetValue(TARGET_KIND.CATEGORY, category.id),
        label: t("targets.anyInCategory", { name: category.name }),
      })),
    },
  ].map(({ label, options }) => ({ label, options: options.filter((option) => !takenValues.has(option.value)) }));

  return (
    <FormSection
      title={t(isBundle ? "targets.bundleLabel" : "targets.nxmLabel")}
      action={
        <AddMenu
          id="promotion-targets"
          label={t("targets.add")}
          describedBy={error ? fieldErrorId("promotion-targets") : undefined}
          groups={groups}
          onAdd={(value) => onChange([...targets, { ...fromTargetValue(value), quantity: 1 }])}
        />
      }
    >
      {targets.length > 0 ? (
        <FormCard>
          <ul>
            {targets.map((target, index) => {
              const { name, category } = describeTarget(target);
              return (
                <PartRow
                  key={toTargetValue(target.kind, target.refId)}
                  leading={<CategoryMark name={category?.name} color={category?.color} />}
                  name={name}
                  quantity={isBundle ? target.quantity : null}
                  onQuantityChange={(quantity) =>
                    onChange(targets.map((current, position) => (position === index ? { ...current, quantity } : current)))
                  }
                  onRemove={() => onChange(targets.filter((_, position) => position !== index))}
                />
              );
            })}
          </ul>
        </FormCard>
      ) : error ? null : (
        <CardNote>{t("targets.empty")}</CardNote>
      )}
      {error ? (
        <div className="px-4 py-2">
          <FieldError id={fieldErrorId("promotion-targets")} message={error} />
        </div>
      ) : null}
    </FormSection>
  );
}
