import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { jsonArray } from "@/lib/json";
import { AddToCart } from "@/components/product/AddToCart";
import { ReviewSection } from "@/components/product/ReviewSection";
import { Stars, PriceTag } from "@/components/ui";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findUnique({ where: { slug } });
  if (!product) return { title: "Design not found" };
  return {
    title: product.title,
    description: product.description.slice(0, 160),
    openGraph: {
      title: product.title,
      description: product.description.slice(0, 160),
      images: jsonArray(product.images),
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await prisma.product.findUnique({
    where: { slug, active: true },
    include: {
      reviews: {
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!product) notFound();

  const images = jsonArray(product.images);
  const colors = jsonArray(product.colors);
  const sizes = jsonArray(product.sizes);
  const rating = product.reviews.length
    ? product.reviews.reduce((s, r) => s + r.rating, 0) / product.reviews.length
    : null;
  const reviews = product.reviews.map((r) => ({
    id: r.id,
    rating: r.rating,
    comment: r.comment,
    createdAt: r.createdAt.toISOString(),
    user: { name: r.user.name },
  }));

  const TONES = ["bg-[#6d1f2b]", "bg-[#a0202f]", "bg-amber-600", "bg-sky-700"];
  let hash = 0;
  for (let i = 0; i < slug.length; i++) hash = (hash + slug.charCodeAt(i)) % 97;
  const tone = product.category === "CUSTOM" ? TONES[3] : TONES[hash % 3];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <nav className="mb-6 text-sm text-stone-500">
        <Link href="/products" className="hover:text-red-700">Shop</Link>
        {" / "}
        <Link href={`/products?category=${product.category}`} className="hover:text-red-700">
          {product.category === "BOTH" ? "Dashain + Tihar" : product.category}
        </Link>
        {" / "}
        <span className="text-stone-900">{product.title}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <div className="space-y-4">
          <div className={`relative aspect-square overflow-hidden rounded-3xl ${tone}`}>
            <Image
              src={images[0]}
              alt={product.title}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-contain p-12"
            />
          </div>
          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {images.map((src) => (
                <div key={src} className="relative aspect-square overflow-hidden rounded-xl border border-stone-200 bg-white">
                  <Image src={src} alt="" fill sizes="128px" className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <h1 className="text-3xl font-black text-stone-900">{product.title}</h1>
          <div className="mt-2"><Stars rating={rating} count={product.reviews.length} /></div>
          <div className="mt-4">
            <PriceTag price={product.price} comparePrice={product.comparePrice} />
            <p className="mt-1 text-xs text-stone-400">Inclusive of all taxes. Printing included.</p>
          </div>

          <p className="mt-5 leading-relaxed text-stone-600">{product.description}</p>

          <div className="mt-6 border-t border-stone-200 pt-6">
            <AddToCart
              product={{
                id: product.id,
                title: product.title,
                sizes,
                colors,
                price: product.price,
                stock: product.stock,
              }}
            />
          </div>

          <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
            <p className="font-bold">Want something completely yours?</p>
            <p className="mt-1">
              Upload your own photo/design or use our in-browser tool — text, colours,
              your festival moment on a tee.
            </p>
            <Link
              href="/design-tool"
              className="mt-3 inline-block rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-stone-700"
            >
              🎨 Design Your Own Tee →
            </Link>
          </div>
        </div>
      </div>

      <ReviewSection slug={slug} initialReviews={reviews} rating={rating} reviewCount={reviews.length} />
    </div>
  );
}