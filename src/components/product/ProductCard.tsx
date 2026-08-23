"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useCartStore } from "@/store/cart";
import { Badge, Button, cn, formatNPR } from "@/components/ui";

export type ProductCardData = {
  id: string;
  slug: string;
  title: string;
  category: string;
  price: number;
  comparePrice: number | null;
  images: string[];
  stock: number;
  rating: number | null;
  reviewCount: number;
};

const TONES = ["bg-[#6d1f2b]", "bg-[#a0202f]", "bg-amber-600", "bg-sky-700"];

function toneFor(slug: string, category: string): string {
  if (category === "CUSTOM") return TONES[3];
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h + slug.charCodeAt(i)) % 97;
  return TONES[h % 3];
}

function badgeFor(category: string): { text: string; tone: "red" | "purple" | "amber" } {
  if (category === "DASHAIN") return { text: "Dashain", tone: "red" };
  if (category === "TIHAR") return { text: "Tihar", tone: "purple" };
  return { text: "Dashain + Tihar", tone: "amber" };
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const [quickOpen, setQuickOpen] = useState(false);
  const tone = toneFor(product.slug, product.category);
  const badge = badgeFor(product.category);
  const outOfStock = product.stock <= 0;

  return (
    <div className="relative">
      <Link
        href={`/products/${product.slug}`}
        className="group block overflow-hidden rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
      >
        <div className={cn("relative h-[220px] overflow-hidden", tone)}>
          <Image
            src={product.images[0]}
            alt={product.title}
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            className="object-contain p-7 transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute left-3 top-3">
            <Badge tone={badge.tone}>{badge.text}</Badge>
          </div>
          {outOfStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-stone-950/55 px-4 text-center text-sm font-semibold text-white">
              Sold out for the festival
            </div>
          )}
        </div>
        <div className="px-3 pb-3 pt-2.5">
          <h3 className="text-sm font-medium text-stone-900 group-hover:text-red-700">{product.title}</h3>
          <p className="mt-0.5 text-[13px] text-stone-500">
            {formatNPR(product.price)}
            {product.comparePrice && product.comparePrice > product.price && (
              <span className="ml-1.5 text-stone-400 line-through">
                {formatNPR(product.comparePrice)}
              </span>
            )}
          </p>
        </div>
      </Link>

      <button
        type="button"
        onClick={() => setQuickOpen(true)}
        aria-label={`Quick view: ${product.title}`}
        title="Quick view"
        className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/60 text-sm leading-none text-stone-800 backdrop-blur transition-colors hover:bg-white"
      >
        ⋮
      </button>

      {quickOpen && (
        <QuickViewModal product={product} tone={tone} onClose={() => setQuickOpen(false)} />
      )}
    </div>
  );
}

type QuickViewDetail = {
  id: string;
  title: string;
  price: number;
  comparePrice: number | null;
  images: string[];
  sizes: string[];
  colors: string[];
  stock: number;
};

function QuickViewModal({
  product,
  tone,
  onClose,
}: {
  product: ProductCardData;
  tone: string;
  onClose: () => void;
}) {
  const apply = useCartStore((s) => s.apply);
  const [detail, setDetail] = useState<QuickViewDetail | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [size, setSize] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/products/${product.slug}`, { cache: "no-store" });
        if (!res.ok) throw new Error("Could not load product");
        const data = await res.json();
        if (!cancelled) setDetail(data.product);
      } catch {
        if (!cancelled) setLoadError(true);
      }
    })();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [product.slug, onClose]);

  const outOfStock = (detail?.stock ?? product.stock) <= 0;

  async function addToCart() {
    if (!detail || !size || !color) {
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
          productId: detail.id,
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
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/50 md:items-center md:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view: ${product.title}`}
    >
      <div
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white md:max-w-lg md:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between bg-white/90 px-5 py-3 backdrop-blur">
          <span className="text-xs font-semibold text-stone-400">Quick view</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick view"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-stone-100 text-stone-600 transition-colors hover:bg-stone-200"
          >
            ✕
          </button>
        </div>

        {loadError ? (
          <div className="px-5 pb-8 pt-4 text-sm text-stone-500">
            Could not load this design.{" "}
            <Link href={`/products/${product.slug}`} className="font-semibold text-red-700 hover:underline">
              Open the product page instead
            </Link>
          </div>
        ) : !detail ? (
          <div className="px-5 pb-8 pt-4">
            <div className={cn("h-56 animate-pulse rounded-xl", tone)} />
            <div className="mt-4 h-4 w-2/3 animate-pulse rounded bg-stone-200" />
            <div className="mt-2 h-3 w-1/3 animate-pulse rounded bg-stone-200" />
          </div>
        ) : (
          <>
            <div className={cn("relative h-64 overflow-hidden", tone)}>
              <Image
                src={detail.images[0] ?? product.images[0]}
                alt={detail.title}
                fill
                sizes="(max-width: 768px) 100vw, 512px"
                className="object-contain p-8"
              />
            </div>

            <div className="px-5 pb-7 pt-4">
              <h3 className="text-lg font-medium text-stone-900">{detail.title}</h3>
              <p className="mt-1 text-sm text-stone-500">
                {formatNPR(detail.price)}
                {detail.comparePrice && detail.comparePrice > detail.price && (
                  <span className="ml-2 text-stone-400 line-through">
                    {formatNPR(detail.comparePrice)}
                  </span>
                )}
              </p>

              {outOfStock ? (
                <p className="mt-3 text-sm font-semibold text-stone-500">Sold out for the festival</p>
              ) : (
                <>
                  <div className="mt-4 space-y-1.5 border-t border-stone-100 pt-4 text-sm text-stone-600">
                    <p><span className="text-stone-400">Fabric:</span> Heavyweight 100% cotton, unisex fit</p>
                    <p><span className="text-stone-400">Print:</span> In-house screen print</p>
                    <p><span className="text-stone-400">Delivery:</span> Kathmandu, Bhaktapur &amp; Lalitpur only</p>
                  </div>

                  <div className="mt-5">
                    <p className="mb-2 text-sm font-medium text-stone-700">Size</p>
                    <div className="flex flex-wrap gap-2">
                      {detail.sizes.map((s) => (
                        <button
                          key={s}
                          type="button"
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
                  </div>

                  <div className="mt-4">
                    <p className="mb-2 text-sm font-medium text-stone-700">Colour</p>
                    <div className="flex flex-wrap gap-2">
                      {detail.colors.map((c) => (
                        <button
                          key={c}
                          type="button"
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

                  <div className="mt-5 flex items-center gap-4">
                    <label className="flex items-center gap-2 text-sm font-medium text-stone-700">
                      Qty
                      <input
                        type="number"
                        min={1}
                        max={Math.min(50, Math.max(1, detail.stock))}
                        value={qty}
                        onChange={(e) => setQty(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
                        className="h-10 w-16 rounded-lg border border-stone-300 px-2 text-center text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-red-200"
                      />
                    </label>
                    {detail.stock > 0 && detail.stock <= 10 && (
                      <span className="text-xs font-semibold text-amber-600">
                        Only {detail.stock} left in festival stock
                      </span>
                    )}
                  </div>

                  {error && (
                    <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                      {error}
                    </p>
                  )}
                  {added && (
                    <p role="status" className="mt-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
                      Added to cart.{" "}
                      <button onClick={onClose} className="font-bold underline">
                        Keep browsing
                      </button>
                    </p>
                  )}

                  <Button
                    size="lg"
                    className="mt-5 w-full"
                    loading={busy}
                    disabled={outOfStock}
                    onClick={addToCart}
                  >
                    {outOfStock ? "Sold out" : "Add to cart"}
                  </Button>
                </>
              )}

              <p className="mt-4 text-center text-sm">
                <Link
                  href={`/products/${product.slug}`}
                  onClick={onClose}
                  className="font-semibold text-red-700 hover:underline"
                >
                  View full details →
                </Link>
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}