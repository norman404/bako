import { create } from "zustand";

const POS_CATEGORY_FILTER = {
  ALL: "all",
} as const;

interface PosUiState {
  selectedCategory: string;
  isCheckoutOpen: boolean;
  checkoutSessionKey: number;
}

interface PosUiActions {
  setSelectedCategory: (categoryId: string) => void;
  openCheckout: () => void;
  closeCheckout: () => void;
}

type PosStore = PosUiState & PosUiActions;

const initialPosUiState: PosUiState = {
  selectedCategory: POS_CATEGORY_FILTER.ALL,
  isCheckoutOpen: false,
  checkoutSessionKey: 0,
};

const usePosStore = create<PosStore>((set) => ({
  ...initialPosUiState,

  setSelectedCategory: (selectedCategory) => set({ selectedCategory }),

  openCheckout: () =>
    set((state) => ({
      isCheckoutOpen: true,
      checkoutSessionKey: state.checkoutSessionKey + 1,
    })),

  closeCheckout: () => set({ isCheckoutOpen: false }),
}));

export { POS_CATEGORY_FILTER, usePosStore };
