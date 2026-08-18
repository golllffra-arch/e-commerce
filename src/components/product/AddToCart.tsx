"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/store/cart";
import { Button, cn, Alert } from "@/components/ui";

export type AddToCartProduct = {
  id: string;
  title: string;
  sizes: string[];
  colors: string[];
  price: number;
  stock: number;
};

export function AddToCart({ product, sizeClass = "" }: { product: AddToCartProduct; sizeClass?: string }) {
  const router = useRouter();
  const apply = useCartStore((s) => s.apply);
  const [size, setSize] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 10;

  async function addToCart() {
    if (!size || !color) {
      setError("Pick a size and colour first");
      return;
    }
    setBusy(true);
    setError(null);
    setAdded(false);
    try {
      const res = await fetch("/api/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemType: "STOCK",
          productId: product.id,
          size,
          color,
          quantity: qty,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not add to cart. Please try again.");
        return;
      }
      apply(data.cart);
      setAdded(true);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={cn("space-y-5", sizeClass)}>
      <div>
        <p className="mb-2 text-sm font-bold text-stone-700">Size {size ? `— ${size}` : ""}</p>
        <div className="flex flex-wrap gap-2">
          {product.sizes.map((s) => (
            <button
              key={s}
              onClick={() => {
                setSize(s);
                setAdded(false);
              }}
              className={cn(
                "h-10 min-w-10 rounded-lg border px-3 text-sm font-semibold transition-colors",
                size === s
                  ? "border-red-700 bg-red-700 text-white"
                  : "border-stone-300 bg-white text-stone-700 hover:border-stone-500"
              )}
            >
              {s}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-stone-400">Sizes are in standard men&apos;s/unisex fit. Family sizes on request.</p>
      </div>

      <div>
        <p className="mb-2 text-sm font-bold text-stone-700">Colour {color ? `— ${color}` : ""}</p>
        <div className="flex flex-wrap gap-2">
          {product.colors.map((c) => (
            <button
              key={c}
              onClick={() => {
                setColor(c);
                setAdded(false);
              }}
              className={cn(
                "rounded-lg border px-3 py-2 text-sm font-semibold transition-colors",
                color === c
                  ? "border-red-700 bg-red-50 text-red-800 ring-1 ring-red-700"
                  : "border-stone-300 bg-white text-stone-700 hover:border-stone-500"
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <label className="flex items-center gap-2 text-sm font-bold text-stone-700">
          Qty
          <input
            type="number"
            min={1}
            max={Math.min(50, Math.max(1, product.stock))}
            value={qty}
            onChange={(e) => setQty(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
            className="h-10 w-16 rounded-lg border border-stone-300 px-2 text-center text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-red-200"
          />
        </label>
        {lowStock && !outOfStock && (
          <span className="text-xs font-bold text-amber-600">🔥 Only {product.stock} left in festival stock</span>
        )}
      </div>

      {error && <Alert tone="error">{error}</Alert>}
      {added && (
        <Alert tone="success">
          ✅ Added to cart!{" "}
          <button onClick={() => router.push("/cart")} className="font-bold underline">
            View cart →
          </button>
        </Alert>
      )}

      <Button
        size="lg"
        className="w-full"
        loading={busy}
        disabled={outOfStock}
        onClick={addToCart}
      >
        {outOfStock ? "Sold Out" : "Add to Cart"}
      </Button>
    </div>
  );
}