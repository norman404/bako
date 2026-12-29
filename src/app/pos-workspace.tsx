import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";
import { useTranslation } from "react-i18next";
import { useRef, useState } from "react";

import { PosSidebar } from "@/app/pos-sidebar";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  CheckoutModal,
  buildOrderItemsInput,
  buildReceiptLines,
  getReceiptLabels,
  printOrder,
  translatePrintCommandError,
  useCreateOrder,
  usePrintCommands,
  type CheckoutOrder,
  type CreateOrderInput,
} from "@/modules/checkout";
import { usePrinters } from "@/modules/printer";
import { PRINTER_ROLE } from "@/modules/printer";
import {
  CATEGORY_NAV_LAYOUT,
  CategoryNav,
  MenuSelector,
  PRODUCT_KIND,
  ProductCustomizationDialog,
  ProductGrid,
  ProductGridSkeleton,
  ProductSearch,
  useFilteredProducts,
  useMenuStore,
  useMenus,
  useProductModifierGroupsMap,
  type Product,
  type SelectedModifier,
} from "@/modules/menu";
import {
  Cart,
  ORDER_CHANNEL,
  expandCompositeItems,
  isCompositeActive,
  orderPrintName,
  priceCart,
  useOrderStore,
  type CartItem,
  type CartPricing,
} from "@/modules/order";
import { usePromotions } from "@/modules/promotions";
import {
  ReopenedCart,
  reprintOrder,
  useActiveShift,
  useReopenedOrderStore,
  type OrderDetail,
} from "@/modules/shift-reports";
import { useFeatureFlagsStore } from "@/modules/feature-flags";
import { POS_CATEGORY_FILTER, usePosStore } from "@/modules/pos";

interface PosWorkspaceProps {
  onOpenAdmin: () => void;
  onOpenSettings: () => void;
}

function withCurrentProducts(item: CartItem, productsById: Map<string, Product>): CartItem {
  const currentProduct = productsById.get(item.product.id);
  const synced = currentProduct ? { ...item, product: currentProduct } : item;
  if (!synced.composite) return synced;
  return {
    ...synced,
    composite: {
      components: synced.composite.components.map((component) => ({
        product: productsById.get(component.product.id) ?? component.product,
        quantity: component.quantity,
      })),
    },
  };
}

export function PosWorkspace({ onOpenAdmin, onOpenSettings }: PosWorkspaceProps) {
  const { t, i18n } = useTranslation(["app", "menu"]);

  // Read feature flags (sync from Zustand store)
  const { flags } = useFeatureFlagsStore();
  const categoriesEnabled = flags.categories_enabled ?? false;
  const multipleMenusEnabled = flags.multiple_menus_enabled ?? false;
  const shiftManagementEnabled = flags.shift_management_enabled ?? false;
  const comandasEnabled = flags.comandas_enabled ?? false;
  const receiptPrintingEnabled = flags.receipt_printing_enabled ?? true;
  const promotionsEnabled = flags.promotions_enabled ?? false;

  // Shift state
  const { data: activeShift } = useActiveShift();

  const {
    setSelectedCategory,
    isCheckoutOpen,
    openCheckoutModal,
    closeCheckoutModal,
  } = usePosStore(
    useShallow((state) => ({
      setSelectedCategory: state.setSelectedCategory,
      isCheckoutOpen: state.isCheckoutOpen,
      openCheckoutModal: state.openCheckout,
      closeCheckoutModal: state.closeCheckout,
    })),
  );

  const {
    currentOrder,
    activeLineId,
    toggleLine,
    orderName,
    channel,
    deliveryReference,
    setChannel,
    setDeliveryReference,
    setOrderName,
    addItem,
    addComposite,
    handleIncreaseQuantity,
    handleDecreaseQuantity,
    handleRemoveItem,
    handleClearCart,
  } = useOrderStore(
    useShallow((state) => ({
      currentOrder: state.currentOrder,
      activeLineId: state.activeLineId,
      toggleLine: state.toggleLine,
      orderName: state.orderName,
      channel: state.channel,
      deliveryReference: state.deliveryReference,
      setChannel: state.setChannel,
      setDeliveryReference: state.setDeliveryReference,
      setOrderName: state.setOrderName,
      addItem: state.addItem,
      addComposite: state.addComposite,
      handleIncreaseQuantity: state.incrementItemQuantity,
      handleDecreaseQuantity: state.decrementItemQuantity,
      handleRemoveItem: state.removeItem,
      handleClearCart: state.clearOrder,
    })),
  );

  // Conditional data fetching based on feature flags
  const { data: menus = [] } = useMenus();

  // Select default menu or first available menu (derived state)
  const defaultMenu = menus.find((m) => m.isDefault) ?? menus[0];
  const defaultMenuId = defaultMenu?.id ?? null;

  const [selectedMenuId, setSelectedMenuId] = useState<string | null>(null);

  // Sync selectedMenuId with defaultMenuId when it changes (only if not manually set)
  const activeMenuId = selectedMenuId ?? defaultMenuId;

  const { products, categories, activeCategoryId, visibleProducts, productCountByCategory, isLoading } =
    useFilteredProducts({
      menuId: multipleMenusEnabled ? activeMenuId : null,
      categoriesEnabled,
      compositesEnabled: promotionsEnabled,
    });

  const activeCategory = categories.find((category) => category.id === activeCategoryId);
  const searchQuery = useMenuStore((state) => state.productSearch).trim();
  const clearProductSearch = useMenuStore((state) => state.clearProductSearch);

  const modifierGroupsEnabled = flags.modifier_groups_enabled ?? false;
  const productModifierGroups = useProductModifierGroupsMap(products);

  const [customizationProduct, setCustomizationProduct] = useState<Product | null>(null);
  const customizationGroups = customizationProduct
    ? (productModifierGroups[customizationProduct.id] ?? [])
    : [];

  const reopenedOrder = useReopenedOrderStore((state) => state.order);
  const createOrderMutation = useCreateOrder();
  const checkoutInFlight = useRef(false);
  const [isProcessingCheckout, setIsProcessingCheckout] = useState(false);
  const { data: printers = [] } = usePrinters({ enabled: receiptPrintingEnabled || comandasEnabled });
  const defaultReceiptPrinter = printers.find(
    (p) => p.isDefault && p.role === PRINTER_ROLE.RECEIPT,
  ) ?? null;
  const { printCommands } = usePrintCommands({ enabled: comandasEnabled, categories });

  const productsById = new Map(products.map((product) => [product.id, product]));
  const synchronizedCartItems = currentOrder.map((item) => withCurrentProducts(item, productsById));
  const { data: promotions = [] } = usePromotions({ enabled: promotionsEnabled });
  const cartPricing = priceCart(synchronizedCartItems, promotionsEnabled ? promotions : [], {
    applyDiscounts: promotionsEnabled && channel === ORDER_CHANNEL.LOCAL,
  });

  const handleAddComposite = (product: Product) => {
    const components = product.components.flatMap((component) => {
      const componentProduct = productsById.get(component.productId);
      return componentProduct ? [{ product: componentProduct, quantity: component.quantity }] : [];
    });
    if (components.length !== product.components.length) {
      toast.error(t("toast.compositeUnavailable", { productName: product.name }));
      return;
    }

    const insideSchedule = isCompositeActive(product, Date.now());
    addComposite(product, components);
    if (!insideSchedule) toast.info(t("toast.compositeAddedSeparately"));
  };

  const handleAddToCart = (product: Product, modifiers?: SelectedModifier[]) => {
    if (checkoutInFlight.current) return;
    if (product.kind === PRODUCT_KIND.COMPOSITE) {
      handleAddComposite(product);
      return;
    }
    if (modifiers && modifiers.length > 0) {
      addItem(product, modifiers);
      setCustomizationProduct(null);
      return;
    }

    if (modifierGroupsEnabled) {
      const groups = productModifierGroups[product.id] ?? [];
      if (groups.length > 0) {
        setCustomizationProduct(product);
        return;
      }
    }

    addItem(product);
  };

  const handleCloseCustomizationDialog = () => {
    setCustomizationProduct(null);
  };

  const handleConfirmCustomization = (modifiers: SelectedModifier[]) => {
    if (!customizationProduct || checkoutInFlight.current) return;
    addItem(customizationProduct, modifiers);
    setCustomizationProduct(null);
  };

  const openCheckout = () => {
    if (synchronizedCartItems.length === 0) {
      return;
    }

    if (shiftManagementEnabled && !activeShift) {
      toast.warning(t('shift:noActiveShiftAlert'));
      return;
    }

    if (channel !== ORDER_CHANNEL.LOCAL) {
      void handleConfirmCheckout({ channel, deliveryReference, orderName, items: buildOrderItemsInput(synchronizedCartItems, cartPricing), payments: [] })
        .catch(() => toast.error(t("order:delivery.saveFailed")));
      return;
    }
    openCheckoutModal();
  };

  const printReceiptTicket = async (
    createdOrder: CheckoutOrder,
    pricing: CartPricing,
    cartItems: CartItem[],
  ) => {
    try {
      const printResult = await printOrder(
        {
          orderName: createdOrder.orderName,
          ticketNumber: createdOrder.ticketNumber,
          createdAt: createdOrder.createdAt,
          total: createdOrder.total,
          ...buildReceiptLines(cartItems, pricing),
          payments: createdOrder.payments.map((payment) => ({
            method: payment.method,
            amount: payment.amount,
            cashReceived: payment.cashReceived,
          })),
        },
        defaultReceiptPrinter,
        getReceiptLabels(t),
        i18n.language,
      );

      printResult.mapErr((printError) => {
        toast.error(t('toast.printError'), {
          description: printError.message,
        });
      });
    } catch (error) {
      toast.error(t('toast.printError'), {
        description: error instanceof Error ? error.message : String(error),
      });
    }
  };

  const printKitchenCommands = async (
    createdOrder: Pick<CheckoutOrder, "channel" | "deliveryReference" | "orderName" | "ticketNumber">,
    cartItems: CartItem[],
  ) => {
    try {
      const commandErrors = await printCommands(
        expandCompositeItems(cartItems),
        orderPrintName(createdOrder.channel, createdOrder.deliveryReference, createdOrder.orderName, createdOrder.ticketNumber),
      );

      for (const commandError of commandErrors) {
        toast.error(t('toast.comandaPrintError'), {
          description: translatePrintCommandError(commandError, t),
        });
      }
    } catch (error) {
      toast.error(t('toast.comandaPrintError'), {
        description: error instanceof Error ? error.message : String(error),
      });
    }
  };

  const handleConfirmCheckout = async (input: CreateOrderInput) => {
    if (checkoutInFlight.current) return;
    checkoutInFlight.current = true;
    setIsProcessingCheckout(true);
    try {
      const orderInput = shiftManagementEnabled && activeShift
        ? { ...input, shiftId: activeShift.id }
        : input;

      const createdOrder = await createOrderMutation.mutateAsync(orderInput);

      handleClearCart();
      closeCheckoutModal();

      toast.success(t('toast.orderSaved', { ticketNumber: createdOrder.ticketNumber }));

      if (receiptPrintingEnabled && createdOrder.channel === ORDER_CHANNEL.LOCAL) {
        void printReceiptTicket(createdOrder, cartPricing, synchronizedCartItems);
      }

      if (comandasEnabled) {
        void printKitchenCommands(createdOrder, synchronizedCartItems);
      } else if (createdOrder.channel !== ORDER_CHANNEL.LOCAL) {
        toast.warning(t("order:delivery.printDisabled"));
      }
    } finally {
      checkoutInFlight.current = false;
      setIsProcessingCheckout(false);
    }
  };

  const printUpdatedReceipt = async (order: OrderDetail) => {
    const printResult = await reprintOrder(order, defaultReceiptPrinter, getReceiptLabels(t), i18n.language);
    printResult.mapErr((printError) => toast.error(t("toast.printError"), { description: printError.message }));
  };

  const categoryNavProps = {
    categories,
    activeCategoryId,
    onCategoryChange: (categoryId: string) => {
      clearProductSearch();
      setSelectedCategory(categoryId);
    },
    productCountByCategory,
  };

  return (
    <div
      data-workspace="pos"
      className="grid h-dvh grid-cols-[76px_minmax(0,1fr)_316px] grid-rows-[minmax(0,1fr)] overflow-hidden bg-surface text-text wide:grid-cols-[208px_minmax(0,1fr)_356px]"
    >
      <PosSidebar
        shiftManagementEnabled={shiftManagementEnabled}
        onOpenAdmin={() => {
          setCustomizationProduct(null);
          onOpenAdmin();
        }}
        onOpenSettings={onOpenSettings}
      >
        {categoriesEnabled ? (
          <CategoryNav
            {...categoryNavProps}
            layout={CATEGORY_NAV_LAYOUT.LIST}
            className="scrollbar-none -mx-1 -my-1 hidden min-h-0 content-start gap-0.5 overflow-y-auto p-1 wide:grid"
          />
        ) : null}
      </PosSidebar>

      <main className="flex min-h-0 min-w-0 flex-col">
        <header
          className="flex h-17 shrink-0 items-center gap-2 px-4 short:h-15 wide:gap-4 wide:px-5"
          data-tauri-drag-region
        >
          <h1 className="heading pointer-events-none mr-auto truncate max-wide:sr-only">
            {activeCategory?.name ?? t(categoriesEnabled ? "menu:categoryNav.all" : "menu:sectionTitles.products")}
          </h1>
          {multipleMenusEnabled ? (
            <MenuSelector menus={menus} selectedMenuId={activeMenuId} onSelect={setSelectedMenuId} />
          ) : null}
          <ProductSearch className="min-w-0 max-wide:flex-1 wide:w-75" />
        </header>

        {categoriesEnabled ? (
          <CategoryNav
            {...categoryNavProps}
            layout={CATEGORY_NAV_LAYOUT.CHIPS}
            className="scrollbar-none -mt-1 grid max-h-44 shrink-0 grid-cols-[repeat(3,minmax(0,auto))] gap-1 overflow-y-auto px-4 pb-3 pt-1 wide:hidden"
          />
        ) : null}

        <div
          key={`${activeMenuId}-${activeCategoryId}`}
          className="scrollbar-thin min-h-0 flex-1 overflow-y-auto overscroll-contain"
        >
          {isLoading ? (
            <ProductGridSkeleton label={t("menu:productGrid.loading")} />
          ) : visibleProducts.length > 0 ? (
            <ProductGrid
              products={visibleProducts}
              categories={categoriesEnabled ? categories : []}
              onAddToCart={handleAddToCart}
              productModifierGroups={productModifierGroups}
            />
          ) : (
            <EmptyState className="grid h-full place-content-center justify-items-center gap-3">
              {searchQuery ? (
                <>
                  <p className="[overflow-wrap:anywhere]">{t("empty.noResults", { query: searchQuery })}</p>
                  <Button variant="secondary" size="medium" onClick={clearProductSearch}>
                    {t("search.clearAriaLabel")}
                  </Button>
                </>
              ) : (
                <p>
                  {t(activeCategoryId === POS_CATEGORY_FILTER.ALL ? "empty.noProducts" : "empty.noProductsInCategory")}
                </p>
              )}
            </EmptyState>
          )}
        </div>
      </main>

      {reopenedOrder ? (
        <ReopenedCart
          order={reopenedOrder}
          items={synchronizedCartItems}
          promotions={promotions}
          promotionsEnabled={promotionsEnabled}
          onSaved={(savedOrder, addedItems) => {
            if (receiptPrintingEnabled) void printUpdatedReceipt(savedOrder);
            if (comandasEnabled && addedItems.length > 0) void printKitchenCommands(savedOrder, addedItems);
          }}
        />
      ) : (
        <Cart
          items={synchronizedCartItems}
          pricing={cartPricing}
          activeLineId={activeLineId}
          orderName={orderName}
          channel={channel}
          deliveryReference={deliveryReference}
          isSubmitting={isProcessingCheckout}
          onChannelChange={setChannel}
          onDeliveryReferenceChange={setDeliveryReference}
          onOrderNameChange={setOrderName}
          onToggleLine={toggleLine}
          onIncreaseQuantity={handleIncreaseQuantity}
          onDecreaseQuantity={handleDecreaseQuantity}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onCheckout={openCheckout}
        />
      )}

      {isCheckoutOpen ? (
        <CheckoutModal
          items={synchronizedCartItems}
          pricing={cartPricing}
          orderName={orderName}
          isSubmitting={isProcessingCheckout}
          onClose={closeCheckoutModal}
          onConfirmCheckout={handleConfirmCheckout}
        />
      ) : null}

      {customizationProduct !== null ? (
        <ProductCustomizationDialog
          product={customizationProduct}
          category={
            categoriesEnabled
              ? categories.find((category) => category.id === customizationProduct.categoryId)
              : undefined
          }
          groups={customizationGroups}
          onConfirm={handleConfirmCustomization}
          onClose={handleCloseCustomizationDialog}
        />
      ) : null}
    </div>
  );
}
