import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { jsonArray } from "@/lib/json";
import { ProductCard, type ProductCardData } from "@/components/product/ProductCard";

export const dynamic = "force-dynamic";

async function getFeatured(category: string): Promise<ProductCardData[]> {
  const products = await prisma.product.findMany({
    where: { active: true, OR: [{ category }, { category: "BOTH" }] },
    orderBy: { featured: "desc" },
    take: 4,
    include: { reviews: { select: { rating: true } } },
  });
  return products.map((p) => ({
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
}

export default async function HomePage() {
  const [dashain, tihar] = await Promise.all([
    getFeatured("DASHAIN"),
    getFeatured("TIHAR"),
  ]);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-red-800 via-red-900 to-stone-950 text-white">
        <div className="absolute inset-0 opacity-10" aria-hidden>
          <div className="absolute -left-20 -top-20 h-96 w-96 rounded-full bg-amber-400 blur-3xl" />
          <div className="absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-red-500 blur-3xl" />
        </div>
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-16 md:grid-cols-2 md:items-center md:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-bold uppercase tracking-widest text-amber-300">
              🪁 Dashain • 🪔 Tihar — Festival 2026
            </span>
            <h1 className="mt-5 text-4xl font-black leading-tight sm:text-5xl">
              Wear the Festival.
              <br />
              <span className="text-amber-400">Tika. Mala. Diyo.</span>
            </h1>
            <p className="mt-4 max-w-md text-lg text-red-100">
              Festival tees designed in Kathmandu, printed in-house, delivered
              in 2–3 days across the Valley. Or bring your own design — we print
              it for you.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/products"
                className="rounded-xl bg-amber-400 px-6 py-3.5 font-bold text-stone-950 shadow-lg transition-colors hover:bg-amber-300"
              >
                Shop Festival Designs
              </Link>
              <Link
                href="/design-tool"
                className="rounded-xl border border-white/30 bg-white/10 px-6 py-3.5 font-bold text-white backdrop-blur transition-colors hover:bg-white/20"
              >
                🎨 Design Your Own
              </Link>
            </div>
            <p className="mt-6 text-sm text-red-200">
              ⚡ Limited festival stock · Free delivery over Rs 2,500 · eSewa, Khalti & COD
            </p>
          </div>
          <div className="relative mx-auto w-full max-w-sm">
            <div className="overflow-hidden rounded-3xl border-4 border-amber-400/30 shadow-2xl">
              <Image
                src="/products/dashain-tika.svg"
                alt="Dashain tika t-shirt design"
                width={480}
                height={480}
                className="aspect-square w-full bg-white object-cover"
              />
            </div>
            <div className="absolute -bottom-5 -right-5 rounded-2xl bg-white px-4 py-3 text-stone-900 shadow-xl">
              <p className="text-xs font-semibold text-stone-500">From</p>
              <p className="text-xl font-black">Rs 799</p>
            </div>
          </div>
        </div>
      </section>

      {/* Urgency strip */}
      <section className="border-b border-amber-200 bg-amber-50">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-10 gap-y-2 px-4 py-3 text-sm font-semibold text-amber-900">
          <span>🔥 Selling fast — festival stock is limited</span>
          <span>🚚 2–3 day delivery in Kathmandu Valley</span>
          <span>💳 eSewa · Khalti · Cash on Delivery</span>
        </div>
      </section>

      {/* Dashain collection */}
      <CollectionSection
        id="dashain"
        emoji="🪁"
        title="Dashain Collection"
        subtitle="Tika, mala and victory — built for family tika day."
        products={dashain}
        categoryFilter="DASHAIN"
      />

      {/* Custom design banner */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="grid overflow-hidden rounded-3xl border border-stone-200 bg-gradient-to-br from-stone-900 to-red-950 text-white md:grid-cols-2">
          <div className="p-8 md:p-12">
            <span className="text-xs font-bold uppercase tracking-widest text-red-400">
              Custom tee studio
            </span>
            <h2 className="mt-3 text-3xl font-black">
              Your photo. Your idea. Your tee.
            </h2>
            <p className="mt-3 text-red-100">
              Upload a design or build one in our browser tool — add text, your
              photo, whatever fits the festival. Our team reviews the artwork
              before printing.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/design-tool"
                className="rounded-xl bg-amber-400 px-5 py-3 font-bold text-stone-950 hover:bg-amber-300"
              >
                Open Design Tool
              </Link>
              <Link
                href="/products/dashain-tika-special"
                className="rounded-xl border border-white/30 px-5 py-3 font-bold hover:bg-white/10"
              >
                See Existing Designs
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 p-8 md:p-12">
            {["/products/tihar-diyo.svg", "/products/dashain-bajra.svg", "/products/fest-combo.svg", "/products/dashain-swing.svg"].map((src) => (
              <Image
                key={src}
                src={src}
                alt="Custom print example"
                width={200}
                height={200}
                className="aspect-square w-full rounded-2xl bg-stone-800 object-cover"
              />
            ))}
          </div>
        </div>
      </section>

      {/* Tihar collection */}
      <CollectionSection
        id="tihar"
        emoji="🪔"
        title="Tihar Collection"
        subtitle="Diyo, rangoli and Laxmi Puja — light up the festival."
        products={tihar}
        categoryFilter="TIHAR"
      />

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 pb-20">
        <h2 className="text-center text-3xl font-black text-stone-900">How it works</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              icon: "👕",
              title: "1. Pick & personalise",
              text: "Choose a festival design, or upload your own art and pick size and colour.",
            },
            {
              icon: "🖨️",
              title: "2. We print in-house",
              text: "Our studio prints on heavyweight 100% cotton. Custom art is checked by our team first.",
            },
            {
              icon: "🛵",
              title: "3. Delivered in 2–3 days",
              text: "To Kathmandu, Bhaktapur or Lalitpur. Pay by eSewa, Khalti or on delivery.",
            },
          ].map((s) => (
            <div
              key={s.title}
              className="rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm"
            >
              <div className="text-4xl">{s.icon}</div>
              <h3 className="mt-4 text-lg font-bold text-stone-900">{s.title}</h3>
              <p className="mt-2 text-sm text-stone-500">{s.text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function CollectionSection({
  id,
  emoji,
  title,
  subtitle,
  products,
  categoryFilter,
}: {
  id: string;
  emoji: string;
  title: string;
  subtitle: string;
  products: ProductCardData[];
  categoryFilter: string;
}) {
  return (
    <section id={id} className="mx-auto max-w-7xl px-4 py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-stone-900">
            {emoji} {title}
          </h2>
          <p className="mt-1 text-stone-500">{subtitle}</p>
        </div>
        <Link
          href={`/products?category=${categoryFilter}`}
          className="font-bold text-red-700 hover:text-red-900"
        >
          View all →
        </Link>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}