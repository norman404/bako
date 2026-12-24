import { useTranslation } from "react-i18next";

import { categoryAccent } from "@/lib/color";
import { cn } from "@/lib/utils";
import type { Category } from "../category";
import { CategoryMark } from "./CategoryMark";

const CATEGORY_NAV_LAYOUT = {
  LIST: "list",
  CHIPS: "chips",
} as const;

type CategoryNavLayout = (typeof CATEGORY_NAV_LAYOUT)[keyof typeof CATEGORY_NAV_LAYOUT];

interface CategoryNavProps {
  layout: CategoryNavLayout;
  categories: Category[];
  activeCategoryId: string | "all";
  onCategoryChange: (categoryId: string | "all") => void;
  productCountByCategory: Record<string, number>;
  className?: string;
}

function CategoryNav({
  layout,
  categories,
  activeCategoryId,
  onCategoryChange,
  productCountByCategory,
  className,
}: CategoryNavProps) {
  const { t } = useTranslation("menu");
  const totalCount = Object.values(productCountByCategory).reduce((sum, count) => sum + count, 0);
  const Item = layout === CATEGORY_NAV_LAYOUT.LIST ? CategoryRow : CategoryChip;

  return (
    <div role="group" aria-label={t("categoryNav.ariaLabel")} className={className}>
      <Item
        name={t("categoryNav.all")}
        count={totalCount}
        isActive={activeCategoryId === "all"}
        onSelect={() => onCategoryChange("all")}
      />
      {categories.map((category) => (
        <Item
          key={category.id}
          category={category}
          name={category.name}
          count={productCountByCategory[category.id] ?? 0}
          isActive={activeCategoryId === category.id}
          onSelect={() => onCategoryChange(category.id)}
        />
      ))}
    </div>
  );
}

interface CategoryItemProps {
  category?: Category;
  name: string;
  count: number;
  isActive: boolean;
  onSelect: () => void;
}

const ITEM_CLASS_NAME =
  "flex h-11 min-w-0 cursor-pointer items-center rounded-control text-left transition-colors duration-150 hover:text-text";

function CategoryRow({ category, name, count, isActive, onSelect }: CategoryItemProps) {
  return (
    <button
      type="button"
      aria-pressed={isActive}
      title={name}
      onClick={onSelect}
      className={cn(
        ITEM_CLASS_NAME,
        "w-full gap-2.5 px-3 text-base",
        isActive ? "bg-fill font-semibold text-text" : "font-medium text-text-secondary hover:bg-hover",
      )}
    >
      <CategoryMark name={category?.name} color={category?.color} />
      <span className="truncate">{name}</span>{" "}
      <span className={cn("ml-auto text-xs", isActive ? "text-text-muted" : "text-text-dim")}>{count}</span>
    </button>
  );
}

function CategoryChip({ category, name, isActive, onSelect }: CategoryItemProps) {
  const swatch = category?.color ? categoryAccent(category.color).text : undefined;

  return (
    <button
      type="button"
      aria-pressed={isActive}
      title={name}
      onClick={onSelect}
      className={cn(
        ITEM_CLASS_NAME,
        "gap-1.5 px-1.5 text-sm",
        isActive
          ? "bg-border-strong font-semibold text-text"
          : "bg-surface-raised font-medium text-text-secondary hover:bg-fill",
      )}
    >
      <span aria-hidden="true" className="size-2.5 shrink-0 rounded-[3px] bg-text-dim" style={{ backgroundColor: swatch }} />
      <span className="truncate">{name}</span>
    </button>
  );
}

export { CATEGORY_NAV_LAYOUT, CategoryNav };
