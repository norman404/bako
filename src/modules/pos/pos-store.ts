import { create } from "zustand";

const POS_CATEGORY_FILTER = {
  ALL: "all",
} as const;

interface PosUiState {
  selectedCategory: string;
  isCheckoutOpen: boolean;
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
};

const usePosStore = create<PosStore>((set) => ({
  ...initialPosUiState,

  setSelectedCategory: (selectedCategory) => set({ selectedCategory }),

  openCheckout: () => set({ isCheckoutOpen: true }),

  closeCheckout: () => set({ isCheckoutOpen: false }),
}));

export { POS_CATEGORY_FILTER, usePosStore };
