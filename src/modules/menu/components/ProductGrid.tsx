import { Clock, SlidersHorizontal } from "lucide-react";
import { useTranslation } from "react-i18next";

import { formatPosCurrency } from "@/lib/currency";
import { isScheduleActive } from "@/lib/weekly-schedule";
import { useFeatureFlagsStore } from "@/modules/feature-flags";
import type { Category } from "../category";
import type { ModifierGroup } from "../modifier-group";
import { PRODUCT_KIND, type Product } from "../product";
import { CategoryMark } from "./CategoryMark";

interface ProductGridProps {
  products: Product[];
  categories: Category[];
  onAddToCart: (product: Product) => void;
  productModifierGroups?: Record<string, ModifierGroup[]>;
}

const GRID_CLASS_NAME = [
  "grid content-start gap-2.5 px-4 pb-4 pt-1.5",
  "auto-rows-[minmax(122px,auto)] grid-cols-[repeat(auto-fill,minmax(140px,1fr))]",
  "wide:auto-rows-[minmax(132px,auto)] wide:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] wide:gap-3 wide:px-5 wide:pb-5",
  "roomy:auto-rows-[minmax(148px,auto)] roomy:grid-cols-[repeat(auto-fill,minmax(180px,1fr))]",
].join(" ");

const SKELETON_TILES = 8;

function ProductGrid({ products, categories, onAddToCart, productModifierGroups }: ProductGridProps) {
  const modifierGroupsEnabled = useFeatureFlagsStore((state) => state.flags.modifier_groups_enabled ?? false);
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const now = new Date();

  return (
    <div className={GRID_CLASS_NAME}>
      {products.map((product) => (
        <ProductTile
          key={product.id}
          product={product}
          category={categoryById.get(product.categoryId)}
          isCustomizable={modifierGroupsEnabled && (productModifierGroups?.[product.id] ?? []).length > 0}
          isOutsideSchedule={
            product.kind === PRODUCT_KIND.COMPOSITE &&
            product.availabilitySchedule !== null &&
            !isScheduleActive(product.availabilitySchedule, now)
          }
          onAdd={() => onAddToCart(product)}
        />
      ))}
    </div>
  );
}

interface ProductTileProps {
  product: Product;
  category?: Category;
  isCustomizable: boolean;
  isOutsideSchedule: boolean;
  onAdd: () => void;
}

function ProductTile({ product, category, isCustomizable, isOutsideSchedule, onAdd }: ProductTileProps) {
  const { t } = useTranslation("menu");
  const priceId = `product-${product.id}-price`;
  const tagId = `product-${product.id}-tag`;

  return (
    <button
      type="button"
      onClick={onAdd}
      aria-label={t("productGrid.addAriaLabel", { productName: product.name })}
      aria-describedby={`${priceId} ${tagId}`}
      className="grid cursor-pointer grid-rows-[24px_1fr_auto] rounded-card bg-tile p-3.5 text-left transition-colors duration-150 hover:bg-fill active:bg-border-strong"
    >
      <span className="flex items-center justify-between gap-2">
        {category ? <CategoryMark name={category.name} color={category.color} /> : <span />}
        <span id={tagId} className="text-xs text-text-dim">
          {isOutsideSchedule ? (
            <span title={t("composite.outsideSchedule")}>
              <Clock className="size-4 text-warning" aria-hidden="true" />
              <span className="sr-only">{t("composite.outsideSchedule")}</span>
            </span>
          ) : product.kind === PRODUCT_KIND.COMPOSITE ? (
            t("composite.badge")
          ) : isCustomizable ? (
            <span title={t("modifierBadge.label")}>
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              <span className="sr-only">{t("modifierBadge.label")}</span>
            </span>
          ) : null}
        </span>
      </span>
      <span className="self-end pt-2 font-semibold leading-tight tracking-[-0.005em] text-text [overflow-wrap:anywhere]">
        {product.name}
      </span>
      <span id={priceId} className="mt-0.5 text-text-secondary">
        {formatPosCurrency(product.price)}
      </span>
    </button>
  );
}

function ProductGridSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className={GRID_CLASS_NAME}>
      {Array.from({ length: SKELETON_TILES }, (_, index) => (
        <span key={index} className="animate-pulse rounded-card bg-tile" />
      ))}
    </div>
  );
}

export { ProductGrid, ProductGridSkeleton };
