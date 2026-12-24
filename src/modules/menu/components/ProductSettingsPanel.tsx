import { Archive, Package, SearchX } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import {
  CheckOption,
  FormCard,
  FormGroupRow,
  FormRow,
  SwitchRow,
  TextRow,
} from "@/components/ui/EditorFields";
import { EditorPane } from "@/components/ui/EditorPane";
import { FieldError } from "@/components/ui/FieldError";
import { combineQueries, DetailPlaceholder, ListDetail, ListPane, ListRow } from "@/components/ui/ListDetail";
import { NewButton } from "@/components/ui/NewButton";
import { RemoveAction } from "@/components/ui/RemoveAction";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatPosCurrency } from "@/lib/currency";
import { useEditorForm } from "@/lib/use-editor-form";
import { useEditorSelection } from "@/lib/use-editor-selection";
import { useFeatureFlagsStore } from "@/modules/feature-flags";

import type { Category } from "../category";
import { emptyProductForm, parseProductForm, productToForm } from "../lib/product-form";
import { translateMenuError } from "../lib/translate-menu-error";
import { PRODUCT_KIND, type Product } from "../product";
import { sortProductsForMenu } from "../product-order";
import { useCategories } from "../use-categories";
import { useMenus } from "../use-menus";
import { useArchiveProduct, useCreateProduct, useProducts, useUpdateProduct } from "../use-products";
import { CategoryMark } from "./CategoryMark";
import { CompositeProductFields } from "./CompositeProductFields";

function matchesSearch(product: Product, search: string): boolean {
  return `${product.name} ${product.description}`.toLowerCase().includes(search.trim().toLowerCase());
}

export function ProductSettingsPanel() {
  const { t } = useTranslation("catalog");
  const categoriesEnabled = useFeatureFlagsStore((state) => state.flags.categories_enabled ?? false);
  const productsQuery = useProducts();
  const categoriesQuery = useCategories();
  const [search, setSearch] = useState("");

  const query = combineQueries(productsQuery, categoriesQuery);
  const categories = categoriesQuery.data ?? [];
  const products = sortProductsForMenu(productsQuery.data ?? [], categories);
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const visibleProducts = products.filter((product) => matchesSearch(product, search));
  const { selected, editorKey, open } = useEditorSelection(products, products[0]);

  const emptyList =
    products.length > 0
      ? { icon: SearchX, message: t("products.noResults") }
      : { icon: Package, message: t("products.empty") };

  return (
    <ListDetail>
      <ListPane
        title={t("products.title")}
        action={<NewButton text={t("products.new")} label={t("products.newTitle")} onClick={() => open(null)} />}
        search={
          <SearchInput
            aria-label={t("products.searchLabel")}
            placeholder={t("products.search")}
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
          />
        }
        query={query}
        empty={visibleProducts.length > 0 ? null : emptyList}
      >
        {visibleProducts.map((product) => (
          <ListRow
            key={product.id}
            isSelected={product.id === selected?.id}
            leading={categoriesEnabled ? <ProductMark category={categoryById.get(product.categoryId)} /> : null}
            title={product.name}
            detail={product.description ? <span className="max-wide:hidden">{product.description}</span> : null}
            trailing={
              <span className="shrink-0 text-right">
                <span className="block font-medium">{formatPosCurrency(product.price)}</span>{" "}
                <span className="mt-0.5 block text-xs text-text-dim">
                  {t("products.prepTime", { count: product.prepTimeMinutes })}
                </span>
              </span>
            }
            onSelect={() => open(product.id)}
          />
        ))}
      </ListPane>
      {query.isPending || query.isLoadingError ? (
        <DetailPlaceholder />
      ) : (
        <ProductEditor
          key={editorKey}
          product={selected}
          products={products}
          categories={categories}
          onDone={() => open(null)}
        />
      )}
    </ListDetail>
  );
}

function ProductMark({ category }: { category?: Category }) {
  return <CategoryMark name={category?.name} color={category?.color} />;
}

interface ProductEditorProps {
  product: Product | null;
  products: Product[];
  categories: Category[];
  onDone: () => void;
}

function ProductEditor({ product, products, categories, onDone }: ProductEditorProps) {
  const { t } = useTranslation(["catalog", "errors"]);
  const categoriesEnabled = useFeatureFlagsStore((state) => state.flags.categories_enabled ?? false);
  const multipleMenusEnabled = useFeatureFlagsStore((state) => state.flags.multiple_menus_enabled ?? false);
  const promotionsEnabled = useFeatureFlagsStore((state) => state.flags.promotions_enabled ?? false);
  const { data: menus = [] } = useMenus();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const archiveProduct = useArchiveProduct();

  const { form, patch, errorOf, saveError, attempt, submit } = useEditorForm({
    idPrefix: "product",
    initialForm: product ? productToForm(product) : emptyProductForm(categories[0]?.id ?? ""),
    parse: parseProductForm,
    save: async (input) => {
      if (product) await updateProduct.mutateAsync({ id: product.id, input });
      else await createProduct.mutateAsync(input);
      onDone();
    },
    describeError: (error) => translateMenuError(error, t),
  });

  const hasCategories = categories.length > 0;
  const canBeComposite = promotionsEnabled || product?.kind === PRODUCT_KIND.COMPOSITE;
  const isOutOfMenus = menus.length > 0 && form.menuIds.length === 0;

  return (
    <EditorPane
      title={product?.name ?? t("products.newTitle")}
      submitLabel={t(product ? "saveChanges" : "products.create")}
      isSaving={createProduct.isPending || updateProduct.isPending}
      isSubmitDisabled={!hasCategories}
      error={saveError}
      onSubmit={submit}
      removeAction={
        product ? (
          <RemoveAction
            icon={Archive}
            label={t("archive")}
            title={t("archiveTitle", { name: product.name })}
            description={t("products.archiveDescription")}
            isPending={archiveProduct.isPending}
            onConfirm={() =>
              attempt(async () => {
                await archiveProduct.mutateAsync(product.id);
                onDone();
              })
            }
          />
        ) : null
      }
    >
      {hasCategories ? null : <FieldError message={t("errors.categoryRequired")} />}

      <FormCard>
        <TextRow
          id="product-name"
          label={t("name")}
          value={form.name}
          error={errorOf("name")}
          onValueChange={(name) => patch({ name })}
        />
        <TextRow
          id="product-description"
          label={t("description")}
          placeholder={t("optional")}
          value={form.description}
          onValueChange={(description) => patch({ description })}
        />
        {categoriesEnabled && hasCategories ? (
          <FormRow id="product-category" label={t("products.category")} error={errorOf("category")}>
            <Select value={form.categoryId} onValueChange={(categoryId) => patch({ categoryId })}>
              <SelectTrigger id="product-category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormRow>
        ) : null}
        <TextRow
          id="product-image"
          label={t("products.image")}
          placeholder={t("optional")}
          value={form.image}
          onValueChange={(image) => patch({ image })}
        />
      </FormCard>

      <FormCard>
        <TextRow
          id="product-price"
          label={t("products.price")}
          prefix="$"
          placeholder="0.00"
          inputMode="decimal"
          value={form.price}
          error={errorOf("price")}
          onValueChange={(price) => patch({ price })}
          className="max-w-40"
        />
        <TextRow
          id="product-cost"
          label={t("products.cost")}
          prefix="$"
          placeholder={t("optional")}
          inputMode="decimal"
          value={form.costPrice}
          error={errorOf("cost")}
          onValueChange={(costPrice) => patch({ costPrice })}
          className="max-w-40"
        />
        <TextRow
          id="product-prep"
          label={t("products.prep")}
          suffix={t("products.minutes")}
          placeholder="0"
          inputMode="numeric"
          value={form.prepTimeMinutes}
          error={errorOf("prep")}
          onValueChange={(prepTimeMinutes) => patch({ prepTimeMinutes })}
          className="max-w-40"
        />
      </FormCard>

      <FormCard>
        {multipleMenusEnabled ? (
          <FormGroupRow
            id="product-menus"
            label={t("products.menus")}
            note={isOutOfMenus ? <p className="text-sm text-warning">{t("products.outOfMenus")}</p> : null}
          >
            <div className="flex flex-wrap gap-x-6">
              {menus.map((menu) => (
                <CheckOption
                  key={menu.id}
                  id={`product-menu-${menu.id}`}
                  label={menu.name}
                  checked={form.menuIds.includes(menu.id)}
                  onCheckedChange={(isIncluded) =>
                    patch({
                      menuIds: isIncluded ? [...form.menuIds, menu.id] : form.menuIds.filter((id) => id !== menu.id),
                    })
                  }
                />
              ))}
            </div>
          </FormGroupRow>
        ) : null}
        <SwitchRow
          id="product-popular"
          label={t("products.popular")}
          checked={form.isPopular}
          onCheckedChange={(isPopular) => patch({ isPopular })}
        />
        {canBeComposite ? (
          <SwitchRow
            id="product-composite"
            label={t("products.composite")}
            checked={form.isComposite}
            onCheckedChange={(isComposite) => patch({ isComposite })}
          />
        ) : null}
        {form.isComposite && !promotionsEnabled ? (
          <p className="pb-1 text-sm text-warning">{t("products.compositeWithoutPromotions")}</p>
        ) : null}
      </FormCard>

      {form.isComposite ? (
        <CompositeProductFields
          form={form}
          products={products.filter((candidate) => candidate.id !== product?.id)}
          categories={categoriesEnabled ? categories : []}
          errorOf={errorOf}
          onChange={patch}
        />
      ) : null}
    </EditorPane>
  );
}
