"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Badge, Skeleton, formatNPR } from "@/components/ui";

type AdminProduct = {
  id: string;
  slug: string;
  title: string;
  category: string;
  price: number;
  stock: number;
  featured: boolean;
  active: boolean;
  images: string[];
};

export default function AdminProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<AdminProduct[] | null>(null);

  useEffect(() => {
    fetch("/api/products?admin=true&sort=newest", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setProducts(d.products ?? []))
      .catch(() => setProducts([]));
  }, []);

  async function toggle(id: string, field: "active" | "featured", value: boolean) {
    await fetch(`/api/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: value }),
    });
    setProducts((ps) =>
      ps ? ps.map((p) => (p.id === id ? { ...p, [field]: value } : p)) : ps
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-black text-stone-900">Products</h2>
        <button
          onClick={() => router.push("/admin/products/new")}
          className="rounded-xl bg-red-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-800"
        >
          + New product
        </button>
      </div>

      {products === null ? (
        <div className="space-y-3">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs font-bold uppercase tracking-wide text-stone-400">
              <tr>
                <th className="px-4 py-3">Design</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Featured</th>
                <th className="px-4 py-3">Live</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-stone-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-10 w-10 overflow-hidden rounded-lg bg-stone-100">
                        <Image src={p.images[0]} alt="" fill sizes="40px" className="object-cover" />
                      </div>
                      <Link href={`/products/${p.slug}`} className="font-bold text-stone-800 hover:text-red-700 hover:underline">
                        {p.title}
                      </Link>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={p.category === "DASHAIN" ? "red" : p.category === "TIHAR" ? "purple" : "amber"}>{p.category}</Badge>
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatNPR(p.price)}</td>
                  <td className="px-4 py-3">
                    <span className={p.stock <= 10 ? "font-bold text-amber-600" : ""}>{p.stock}</span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggle(p.id, "featured", !p.featured)}
                      className={p.featured ? "text-lg" : "text-lg opacity-25 grayscale"}
                      title="Toggle featured"
                    >
                      ⭐
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggle(p.id, "active", !p.active)}
                      disabled={!p.active}
                      className={p.active ? "text-green-700" : "text-stone-400"}
                      title="Mark hidden"
                    >
                      ●
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/admin/products/${p.id}/edit`} className="text-xs font-bold text-red-700 hover:underline">
                      Edit →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}