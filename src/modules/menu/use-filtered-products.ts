import { useCategories } from "./use-categories";
import { useProducts } from "./use-products";
import {
  filterOfferedProducts,
  filterProductsByCategory,
  filterProductsByName,
  resolveActiveCategoryId,
} from "./product-filters";
import { sortProductsForMenu } from "./product-order";
import { useMenuStore } from "./menu-store";
import { usePosStore } from "@/modules/pos";

interface UseFilteredProductsOptions {
  menuId?: string | null;
  categoriesEnabled?: boolean;
  compositesEnabled?: boolean;
}

/**
 * Encapsula toda la lógica de filtrado y ordenamiento de productos del POS.
 *
 * Regla de búsqueda: cuando hay productSearch activo, el filtro por categoría
 * se ignora automáticamente (equivale a "all"), sin necesidad de acoplar stores.
 */
export function useFilteredProducts({
  menuId,
  categoriesEnabled = false,
  compositesEnabled = false,
}: UseFilteredProductsOptions = {}) {
  const productSearch = useMenuStore((state) => state.productSearch);
  const selectedCategory = usePosStore((state) => state.selectedCategory);

  const { data: products = [], isLoading: isProductsLoading } = useProducts(
    menuId ? [menuId] : undefined
  );
  const { data: categories = [], isLoading: isCategoriesLoading } = useCategories(
    menuId ?? undefined
  );

  const offeredProducts = filterOfferedProducts(products, compositesEnabled);
  const orderedProducts = sortProductsForMenu(offeredProducts, categories);

  const activeCategoryId = resolveActiveCategoryId(
    selectedCategory,
    categoriesEnabled ? categories : [],
    productSearch,
  );

  const categoryFilteredProducts =
    categoriesEnabled
      ? filterProductsByCategory(orderedProducts, activeCategoryId)
      : orderedProducts;

  const visibleProducts = filterProductsByName(categoryFilteredProducts, productSearch);

  const productCountByCategory: Record<string, number> = {};
  for (const product of offeredProducts) {
    productCountByCategory[product.categoryId] =
      (productCountByCategory[product.categoryId] ?? 0) + 1;
  }

  return {
    products,
    categories,
    activeCategoryId,
    visibleProducts,
    productCountByCategory,
    isLoading: isProductsLoading || isCategoriesLoading,
  };
}
