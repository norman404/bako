import { create } from "zustand";
import { ORDER_CHANNEL, type OrderChannel } from "./order-channel";

import type { Product, SelectedModifier } from "@/modules/menu";
import {
  addCompositeToCart,
  addItemToCart,
  decrementItemQuantity,
  incrementItemQuantity,
  removeItemFromCart,
  type CartCompositeComponent,
  type CartItem,
} from "./cart-operations";

interface OrderStore {
  currentOrder: CartItem[];
  activeLineId: string | null;
  orderName: string;
  channel: OrderChannel;
  deliveryReference: string;
  setChannel: (channel: OrderChannel) => void;
  setDeliveryReference: (reference: string) => void;
  setOrderName: (orderName: string) => void;
  addItem: (product: Product, modifiers?: SelectedModifier[]) => void;
  addComposite: (product: Product, components: CartCompositeComponent[]) => void;
  incrementItemQuantity: (lineId: string) => void;
  decrementItemQuantity: (lineId: string) => void;
  removeItem: (lineId: string) => void;
  toggleLine: (lineId: string) => void;
  clearOrder: () => void;
  parkOrder: () => ParkedOrder;
  restoreOrder: (order: ParkedOrder) => void;
}

export type ParkedOrder = Pick<
  OrderStore,
  "currentOrder" | "activeLineId" | "orderName" | "channel" | "deliveryReference"
>;

const EMPTY_ORDER: ParkedOrder = {
  currentOrder: [],
  activeLineId: null,
  orderName: "",
  channel: ORDER_CHANNEL.LOCAL,
  deliveryReference: "",
};

type CartState = Pick<OrderStore, "currentOrder" | "activeLineId">;

function withAddedUnits(previous: CartItem[], next: CartItem[]): CartState {
  const quantityByLine = new Map(previous.map((item) => [item.lineId, item.quantity]));
  let activeLineId: string | null = null;
  for (const item of next) {
    if (item.quantity > (quantityByLine.get(item.lineId) ?? 0)) activeLineId = item.lineId;
  }
  return { currentOrder: next, activeLineId };
}

function withRemovedUnits(next: CartItem[], lineId: string): CartState {
  return { currentOrder: next, activeLineId: next.some((item) => item.lineId === lineId) ? lineId : null };
}

const useOrderStore = create<OrderStore>((set, get) => ({
  ...EMPTY_ORDER,
  setChannel: (channel) => set({ channel, deliveryReference: "" }),
  setDeliveryReference: (deliveryReference) => set({ deliveryReference }),

  setOrderName: (orderName) => set({ orderName }),

  addItem: (product, modifiers = []) =>
    set((state) =>
      withAddedUnits(
        state.currentOrder,
        addItemToCart(state.currentOrder, product, modifiers, crypto.randomUUID(), Date.now()),
      ),
    ),

  addComposite: (product, components) =>
    set((state) =>
      withAddedUnits(
        state.currentOrder,
        addCompositeToCart(state.currentOrder, product, components, () => crypto.randomUUID(), Date.now()),
      ),
    ),

  incrementItemQuantity: (lineId) =>
    set((state) =>
      withAddedUnits(state.currentOrder, incrementItemQuantity(state.currentOrder, lineId, Date.now())),
    ),

  decrementItemQuantity: (lineId) =>
    set((state) => withRemovedUnits(decrementItemQuantity(state.currentOrder, lineId), lineId)),

  removeItem: (lineId) =>
    set((state) => withRemovedUnits(removeItemFromCart(state.currentOrder, lineId), lineId)),

  toggleLine: (lineId) =>
    set((state) => ({ activeLineId: state.activeLineId === lineId ? null : lineId })),

  clearOrder: () => set(EMPTY_ORDER),

  parkOrder: () => {
    const { currentOrder, activeLineId, orderName, channel, deliveryReference } = get();
    set(EMPTY_ORDER);
    return { currentOrder, activeLineId, orderName, channel, deliveryReference };
  },

  restoreOrder: (order) => set(order),
}));

export { useOrderStore };