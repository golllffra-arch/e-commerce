"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { CATEGORIES, SIZES } from "@/lib/constants";
import { cn } from "@/components/ui";

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low → High" },
  { value: "price-desc", label: "Price: High → Low" },
];

const PRICE_BANDS = [
  { label: "Under Rs 900", min: undefined, max: 899 },
  { label: "Rs 900 – 1000", min: 900, max: 1000 },
  { label: "Over Rs 1000", min: 1001, max: undefined },
];

export function FilterBar() {
  const router = useRouter();
  const sp = useSearchParams();

  const setParam = (key: string, value: string | undefined) => {
    const next = new URLSearchParams(sp.toString());
    if (value === undefined || value === "" || value === "ALL") {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    router.push(`/products?${next.toString()}`);
  };

  const pill = (active: boolean) =>
    cn(
      "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
      active
        ? "border-red-700 bg-red-700 text-white"
        : "border-stone-300 bg-white text-stone-700 hover:border-stone-400"
    );

  const activeCategory = sp.get("category") ?? "ALL";
  const activeSize = sp.get("size") ?? "";
  const activeSort = sp.get("sort") ?? "newest";
  const minPrice = sp.get("minPrice");
  const maxPrice = sp.get("maxPrice");
  const activeBand = PRICE_BANDS.findIndex(
    (b) => String(b.min ?? "") === (minPrice ?? "") && String(b.max ?? "") === (maxPrice ?? "")
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-bold uppercase tracking-wide text-stone-400">Festival</span>
        <button className={pill(activeCategory === "ALL")} onClick={() => setParam("category", undefined)}>
          All
        </button>
        {CATEGORIES.filter((c) => c !== "BOTH").map((c) => (
          <button
            key={c}
            className={pill(activeCategory === c)}
            onClick={() => setParam("category", c)}
          >
            {c === "DASHAIN" ? "🪁 Dashain" : "🪔 Tihar"}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-bold uppercase tracking-wide text-stone-400">Size</span>
        {["", ...SIZES].map((s) => (
          <button
            key={s || "all"}
            className={pill(activeSize === s)}
            onClick={() => setParam("size", s || undefined)}
          >
            {s || "All"}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-bold uppercase tracking-wide text-stone-400">Price</span>
        {PRICE_BANDS.map((b, i) => (
          <button
            key={b.label}
            className={pill(activeBand === i)}
            onClick={() => {
              const next = new URLSearchParams(sp.toString());
              if (activeBand === i) {
                next.delete("minPrice");
                next.delete("maxPrice");
              } else {
                if (b.min !== undefined) next.set("minPrice", String(b.min));
                else next.delete("minPrice");
                if (b.max !== undefined) next.set("maxPrice", String(b.max));
                else next.delete("maxPrice");
              }
              router.push(`/products?${next.toString()}`);
            }}
          >
            {b.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={() => {
            const cleared = new URLSearchParams();
            router.push(`/products?${cleared.toString()}`);
          }}
          className="text-xs font-semibold text-stone-400 hover:text-red-700"
        >
          Clear all filters
        </button>
        <select
          value={activeSort}
          onChange={(e) => setParam("sort", e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm text-stone-700 focus:outline-none focus:ring-2 focus:ring-red-200"
        >
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              Sort: {s.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}