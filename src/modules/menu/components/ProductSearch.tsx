import { X } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/SearchInput";
import { cn } from "@/lib/utils";
import { useMenuStore } from "../menu-store";

interface ProductSearchProps {
  className?: string;
}

function ProductSearch({ className }: ProductSearchProps) {
  const { t } = useTranslation("app");

  const productSearch = useMenuStore((state) => state.productSearch);
  const setProductSearch = useMenuStore((state) => state.setProductSearch);
  const clearProductSearch = useMenuStore((state) => state.clearProductSearch);

  return (
    <div className={cn("relative", className)} data-testid="product-search">
      <SearchInput
        type="search"
        placeholder={t("search.placeholder")}
        value={productSearch}
        onChange={(event) => setProductSearch(event.target.value)}
        className={cn("text-ellipsis [&::-webkit-search-cancel-button]:appearance-none", productSearch && "pr-11")}
        aria-label={t("search.ariaLabel")}
      />
      {productSearch ? (
        <Button
          variant="ghost"
          size="icon"
          onClick={clearProductSearch}
          className="absolute right-0 top-0"
          aria-label={t("search.clearAriaLabel")}
        >
          <X className="size-4" aria-hidden="true" />
        </Button>
      ) : null}
    </div>
  );
}

export { ProductSearch };
