"use client";

import { create } from "zustand";
import type { SerializedCartItem } from "@/lib/cart";

export type CartState = {
  items: SerializedCartItem[];
  subtotal: number;
  count: number;
  loaded: boolean;
  loading: boolean;
  error: string | null;
  fetch: () => Promise<void>;
  setLoading: (v: boolean, error?: string | null) => void;
  apply: (cart: { items: SerializedCartItem[]; subtotal: number; count: number }) => void;
  clear: () => void;
};

export const useCartStore = create<CartState>((set) => ({
  items: [],
  subtotal: 0,
  count: 0,
  loaded: false,
  loading: false,
  error: null,
  fetch: async () => {
    set({ loading: true, error: null });
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load cart");
      const cart = await res.json();
      set({ items: cart.items, subtotal: cart.subtotal, count: cart.count, loaded: true, loading: false });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : "Cart error", loading: false });
    }
  },
  setLoading: (v, error = null) => set({ loading: v, error }),
  apply: (cart) =>
    set({
      items: cart.items,
      subtotal: cart.subtotal,
      count: cart.count,
      loaded: true,
      loading: false,
      error: null,
    }),
  clear: () => set({ items: [], subtotal: 0, count: 0, loaded: false }),
}));