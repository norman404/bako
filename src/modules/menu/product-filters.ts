import type { Category } from "./category";
import { PRODUCT_KIND, type Product } from "./product";

export function filterProductsByCategory(
  products: Product[],
  categoryId: string | "all",
): Product[] {
  if (categoryId === "all") {
    return products;
  }
  return products.filter((product) => product.categoryId === categoryId);
}

export function filterProductsByName(products: Product[], query: string): Product[] {
  const q = query.trim().toLowerCase();
  if (!q) return products;
  return products.filter((p) => p.name.toLowerCase().includes(q));
}

export function filterOfferedProducts<T extends Pick<Product, "kind">>(products: T[], compositesEnabled: boolean): T[] {
  return compositesEnabled ? products : products.filter((product) => product.kind !== PRODUCT_KIND.COMPOSITE);
}

export function resolveActiveCategoryId(
  selectedCategoryId: string | "all",
  categories: Pick<Category, "id">[],
  query: string,
): string | "all" {
  const isSearching = query.trim().length > 0;
  const isInMenu = categories.some((category) => category.id === selectedCategoryId);
  return isInMenu && !isSearching ? selectedCategoryId : "all";
}
