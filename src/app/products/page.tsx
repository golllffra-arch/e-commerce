import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { jsonArray } from "@/lib/json";
import { ProductCard, type ProductCardData } from "@/components/product/ProductCard";
import { FilterBar } from "@/components/product/FilterBar";
import { EmptyState } from "@/components/ui";

export const metadata: Metadata = {
  title: "Shop Festival T-Shirts",
  description:
    "Browse Dashain and Tihar t-shirts: tika, marigold, diyo, rangoli and more. Custom prints available. Delivery in Kathmandu, Bhaktapur and Lalitpur.",
};

export const dynamic = "force-dynamic";

type SearchParams = {
  category?: string;
  size?: string;
  minPrice?: string;
  maxPrice?: string;
  q?: string;
  sort?: string;
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;

  const where: Record<string, unknown> = { active: true };
  if (sp.category === "DASHAIN" || sp.category === "TIHAR" || sp.category === "BOTH") {
    where.category = sp.category;
  }
  if (sp.size) where.sizes = { contains: sp.size };
  if (sp.minPrice || sp.maxPrice) {
    where.price = {
      ...(sp.minPrice ? { gte: Number(sp.minPrice) } : {}),
      ...(sp.maxPrice ? { lte: Number(sp.maxPrice) } : {}),
    };
  }
  if (sp.q) where.title = { contains: sp.q };

  const orderBy: Record<string, string> =
    sp.sort === "price-asc" ? { price: "asc" }
      : sp.sort === "price-desc" ? { price: "desc" }
      : { createdAt: "desc" };

  const products = await prisma.product.findMany({
    where: where as never,
    orderBy,
    include: { reviews: { select: { rating: true } } },
  });

  const cards: ProductCardData[] = products.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    category: p.category,
    price: p.price,
    comparePrice: p.comparePrice,
    images: jsonArray(p.images),
    stock: p.stock,
    rating: p.reviews.length
      ? p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length
      : null,
    reviewCount: p.reviews.length,
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-black text-stone-900">
          {sp.category === "DASHAIN" ? "🪁 Dashain Collection" : sp.category === "TIHAR" ? "🪔 Tihar Collection" : "Festival Designs"}
        </h1>
        <p className="mt-1 text-stone-500">
          Pre-made festival tees, ready to print. Want something of your own?{" "}
          <Link href="/design-tool" className="font-bold text-red-700 hover:underline">
            Design it yourself →
          </Link>
        </p>
      </div>

      <FilterBar />

      <div className="mt-8">
        {cards.length === 0 ? (
          <EmptyState
            emoji="🎭"
            title="No designs match those filters"
            subtitle="Try clearing a filter, or design your own festival tee instead."
            action={
              <Link
                href="/design-tool"
                className="rounded-xl bg-red-700 px-5 py-3 text-sm font-bold text-white hover:bg-red-800"
              >
                Open Design Tool
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {cards.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}