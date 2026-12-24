import { useTranslation } from "react-i18next";

import { ScheduleEditor } from "@/components/ScheduleEditor";
import { AddMenu } from "@/components/ui/AddMenu";
import { AmountList, AmountRow } from "@/components/ui/AmountList";
import { CardNote, fieldErrorId, FormCard, FormSection, SwitchRow } from "@/components/ui/EditorFields";
import { FieldError } from "@/components/ui/FieldError";
import { PartRow } from "@/components/ui/PartRow";
import { formatPosCurrency } from "@/lib/currency";

import type { Category } from "../category";
import type { ProductForm } from "../lib/product-form";
import { parseProductPriceInput } from "../lib/product-price";
import { PRODUCT_KIND, type Product } from "../product";
import { CategoryMark } from "./CategoryMark";

interface CompositeProductFieldsProps {
  form: ProductForm;
  products: Product[];
  categories: Category[];
  errorOf: (field: string) => string | null;
  onChange: (changes: Partial<ProductForm>) => void;
}

export function CompositeProductFields({ form, products, categories, errorOf, onChange }: CompositeProductFieldsProps) {
  const { t } = useTranslation("catalog");
  const { components } = form;
  const productById = new Map(products.map((product) => [product.id, product]));
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const candidates = products.filter(
    (product) =>
      product.kind === PRODUCT_KIND.STANDARD && !components.some((component) => component.productId === product.id),
  );
  const error = errorOf("components");

  return (
    <>
      <FormSection
        title={t("products.components")}
        action={
          <AddMenu
            id="product-components"
            label={t("products.addComponent")}
            describedBy={error ? fieldErrorId("product-components") : undefined}
            groups={[
              {
                options: candidates.map((product) => ({
                  value: product.id,
                  label: product.name,
                  detail: formatPosCurrency(product.price),
                })),
              },
            ]}
            onAdd={(productId) => onChange({ components: [...components, { productId, quantity: 1 }] })}
          />
        }
      >
        {components.length > 0 ? (
          <FormCard>
            <ul>
              {components.map(({ productId, quantity }) => {
                const product = productById.get(productId);
                const category = categoryById.get(product?.categoryId ?? "");
                return (
                  <PartRow
                    key={productId}
                    leading={category ? <CategoryMark name={category.name} color={category.color} /> : null}
                    name={product?.name ?? t("products.missing")}
                    quantity={quantity}
                    amount={formatPosCurrency((product?.price ?? 0) * quantity)}
                    onQuantityChange={(nextQuantity) =>
                      onChange({
                        components: components.map((component) =>
                          component.productId === productId ? { productId, quantity: nextQuantity } : component,
                        ),
                      })
                    }
                    onRemove={() =>
                      onChange({ components: components.filter((component) => component.productId !== productId) })
                    }
                  />
                );
              })}
            </ul>
            <PackageComparison form={form} productById={productById} />
          </FormCard>
        ) : error ? null : (
          <CardNote>{t("products.noComponents")}</CardNote>
        )}
        {error ? (
          <div className="px-4 py-2">
            <FieldError id={fieldErrorId("product-components")} message={error} />
          </div>
        ) : null}
      </FormSection>

      <FormCard>
        <SwitchRow
          id="product-composite-schedule"
          label={t("products.priceSchedule")}
          hint={form.hasSchedule ? t("products.priceScheduleHint") : null}
          checked={form.hasSchedule}
          onCheckedChange={(hasSchedule) => onChange({ hasSchedule })}
        />
      </FormCard>

      {form.hasSchedule ? (
        <ScheduleEditor
          idPrefix="product"
          value={form.schedule}
          errorOf={errorOf}
          onChange={(schedule) => onChange({ schedule })}
        />
      ) : null}
    </>
  );
}

interface PackageComparisonProps {
  form: ProductForm;
  productById: ReadonlyMap<string, Product>;
}

function PackageComparison({ form, productById }: PackageComparisonProps) {
  const { t } = useTranslation("catalog");
  const separately = form.components.reduce(
    (total, { productId, quantity }) => total + (productById.get(productId)?.price ?? 0) * quantity,
    0,
  );
  const price = parseProductPriceInput(form.price);
  const savings = price === null ? 0 : separately - price;

  return (
    <div className="grid gap-2 border-t border-border-strong pb-1.5 pt-3 wide:pr-11">
      <AmountList className="gap-2">
        <AmountRow label={t("products.separately")} value={formatPosCurrency(separately)} />
        {savings > 0 ? (
          <AmountRow
            label={t("products.savings")}
            value={formatPosCurrency(savings)}
            valueClassName="font-semibold text-success"
          />
        ) : null}
      </AmountList>
      {savings < 0 ? <FieldError message={t("products.moreExpensive")} /> : null}
    </div>
  );
}
