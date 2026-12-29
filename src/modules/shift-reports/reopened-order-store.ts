import { create } from "zustand";

import { useOrderStore, type ParkedOrder } from "@/modules/order";

import type { KeptQuantities } from "./lib/reopened-order";
import type { OrderDetail } from "./order-management";

interface ReopenedOrderStore {
  order: OrderDetail | null;
  keptQuantities: KeptQuantities;
  parkedOrder: ParkedOrder | null;
  reopen: (order: OrderDetail) => void;
  setKeptQuantity: (itemId: string, quantity: number) => void;
  close: () => void;
}

export const useReopenedOrderStore = create<ReopenedOrderStore>()((set, get) => ({
  order: null,
  keptQuantities: {},
  parkedOrder: null,

  reopen: (order) => {
    if (get().order) return;
    set({ order, keptQuantities: {}, parkedOrder: useOrderStore.getState().parkOrder() });
  },

  setKeptQuantity: (itemId, quantity) =>
    set((state) => ({ keptQuantities: { ...state.keptQuantities, [itemId]: quantity } })),

  close: () => {
    const { parkedOrder } = get();
    if (parkedOrder) useOrderStore.getState().restoreOrder(parkedOrder);
    set({ order: null, keptQuantities: {}, parkedOrder: null });
  },
}));
