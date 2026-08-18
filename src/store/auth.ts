"use client";

import { create } from "zustand";

export type SessionUser = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: string;
};

type AuthState = {
  user: SessionUser | null;
  status: "loading" | "authenticated" | "guest";
  refresh: () => Promise<void>;
  setUser: (user: SessionUser | null) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  status: "loading",
  refresh: async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = await res.json();
      if (data.user) {
        set({ user: data.user, status: "authenticated" });
      } else {
        set({ user: null, status: "guest" });
      }
    } catch {
      set({ user: null, status: "guest" });
    }
  },
  setUser: (user) =>
    set({ user, status: user ? "authenticated" : "guest" }),
}));