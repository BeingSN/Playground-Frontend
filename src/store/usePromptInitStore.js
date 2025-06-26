import { create } from "zustand";

export const usePromptInitStore = create((set) => ({
  hasInitializedPromptItems: false,
  setPromptItemsInitialized: () => set({ hasInitializedPromptItems: true }),
}));
