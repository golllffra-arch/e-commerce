"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { Button, Input, Select, Textarea, Alert, cn } from "@/components/ui";
import { CATEGORIES, SIZES } from "@/lib/constants";

type FormState = {
  slug: string;
  title: string;
  description: string;
  category: string;
  price: string;
  comparePrice: string;
  colors: string[];
  sizes: string[];
  images: string[];
  stock: string;
  featured: boolean;
  active: boolean;
};

const EMPTY: FormState = {
  slug: "",
  title: "",
  description: "",
  category: "DASHAIN",
  price: "",
  comparePrice: "",
  colors: [],
  sizes: [],
  images: [],
  stock: "0",
  featured: false,
  active: true,
};

const ALL_COLORS = ["Black", "White", "Deep Red", "Maroon", "Navy", "Forest Green"];
const ALL_SIZES = [...SIZES];

export default function ProductForm({ mode }: { mode: "new" | "edit" }) {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const isEdit = mode === "edit";

  const [form, setForm] = useState<FormState>(EMPTY);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isEdit) return;
    fetch(`/api/products?admin=true`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        const p = d.products?.find((x: { id: string }) => x.id === params.id);
        if (!p) return;
        setForm({
          slug: p.slug,
          title: p.title,
          description: p.description,
          category: p.category,
          price: String(p.price),
          comparePrice: p.comparePrice ? String(p.comparePrice) : "",
          colors: p.colors,
          sizes: p.sizes,
          images: p.images,
          stock: String(p.stock),
          featured: p.featured,
          active: p.active,
        });
      })
      .catch(() => setError("Could not load product"));
  }, [isEdit, params.id]);

  function toggle(list: "colors" | "sizes", value: string) {
    setForm((f) => ({
      ...f,
      [list]: f[list].includes(value) ? f[list].filter((x) => x !== value) : [...f[list], value],
    }));
  }

  async function uploadImage(file: File) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Only JPG, PNG or WEBP images are allowed");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be 5 MB or smaller");
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/uploads", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Upload failed");
        return;
      }
      setForm((f) => ({ ...f, images: [...f.images, data.url] }));
    } catch {
      setError("Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body = {
      slug: form.slug,
      title: form.title,
      description: form.description,
      category: form.category,
      price: Number(form.price),
      comparePrice: form.comparePrice ? Number(form.comparePrice) : null,
      colors: form.colors,
      sizes: form.sizes,
      images: form.images,
      stock: Number(form.stock),
      featured: form.featured,
      active: form.active,
    };
    try {
      const res = await fetch(isEdit ? `/api/products/${params.id}` : "/api/products", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? (data.details ? JSON.stringify(data.details) : "Could not save"));
        return;
      }
      router.push("/admin/products");
    } catch {
      setError("Network error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-black text-stone-900">{isEdit ? "Edit product" : "New product"}</h2>
        <Button type="submit" loading={busy}>{isEdit ? "Save changes" : "Create product"}</Button>
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6">
        <h3 className="font-black text-stone-900">Basics</h3>
        <Input label="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Slug (URL)"
            required
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })}
            placeholder="dashain-tika-special"
          />
          <Select label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
        </div>
        <Textarea
          label="Description"
          required
          rows={4}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
      </section>

      <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6">
        <h3 className="font-black text-stone-900">Pricing & stock</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="Price (Rs)" required type="number" min={0} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          <Input label="Compare-at price (optional)" type="number" min={0} value={form.comparePrice} onChange={(e) => setForm({ ...form, comparePrice: e.target.value })} />
          <Input label="Stock" required type="number" min={0} value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6">
        <h3 className="font-black text-stone-900">Options</h3>
        <div>
          <p className="mb-2 text-sm font-medium text-stone-700">Colours</p>
          <div className="flex flex-wrap gap-2">
            {ALL_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => toggle("colors", c)}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-sm font-semibold",
                  form.colors.includes(c) ? "border-red-700 bg-red-700 text-white" : "border-stone-300 bg-white text-stone-600"
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium text-stone-700">Sizes</p>
          <div className="flex flex-wrap gap-2">
            {ALL_SIZES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => toggle("sizes", s)}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-sm font-semibold",
                  form.sizes.includes(s) ? "border-red-700 bg-red-700 text-white" : "border-stone-300 bg-white text-stone-600"
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium text-stone-700">Images</p>
          {form.images.length > 0 && (
            <div className="mb-3 grid grid-cols-4 gap-2">
              {form.images.map((src, i) => (
                <div key={src} className="relative aspect-square overflow-hidden rounded-lg border border-stone-200">
                  <Image src={src} alt="" fill sizes="96px" className="object-cover" />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, images: form.images.filter((_, x) => x !== i) })}
                    className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-stone-900/70 text-xs text-white"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-600 hover:border-stone-500">
            {uploading ? "Uploading…" : "⬆ Upload art"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadImage(f);
              }}
            />
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-6">
        <h3 className="font-black text-stone-900">Visibility</h3>
        <div className="mt-3 flex gap-6">
          <label className="flex items-center gap-2 text-sm font-semibold text-stone-700">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="accent-red-700" />
            Live on the store
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold text-stone-700">
            <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="accent-red-700" />
            Featured on homepage
          </label>
        </div>
      </section>
    </form>
  );
}