// Components
export { Cart, CartDiscounts } from "./Cart";
export { CartLine } from "./CartLine";

// Domain
export type { CartCompositeComponent, CartItem, CartTotals } from "./cart-operations";
export { addCompositeToCart, addItemToCart, expandCompositeItems, isCompositeActive } from "./cart-operations";
export { calculateCartTotals } from "./cart-operations";
export { getLinePricing, priceCart, type CartLinePricing, type CartPricing } from "./cart-pricing";

// Store
export { useOrderStore, type ParkedOrder } from "./order-store";

// Order name
export { normalizeOrderName, ORDER_NAME_MAX_LENGTH } from "./order-name";
export {
  ORDER_CHANNEL,
  DELIVERY_REFERENCE_MAX_LENGTH,
  isOrderChannel,
  normalizeDeliveryReference,
  orderPrintName,
  type OrderChannel,
} from "./order-channel";
