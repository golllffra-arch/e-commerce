"use client";

import { useEffect } from "react";
import { useCartStore } from "@/store/cart";
import { useAuthStore } from "@/store/auth";

export function Providers({ children }: { children: React.ReactNode }) {
  const fetchCart = useCartStore((s) => s.fetch);
  const refreshAuth = useAuthStore((s) => s.refresh);

  useEffect(() => {
    refreshAuth();
    fetchCart();
  }, [refreshAuth, fetchCart]);

  return <>{children}</>;
}