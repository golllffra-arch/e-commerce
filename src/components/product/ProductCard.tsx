import Link from "next/link";
import Image from "next/image";
import { Stars, PriceTag, Badge } from "@/components/ui";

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

export function ProductCard({ product }: { product: ProductCardData }) {
  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 10;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white transition-shadow hover:shadow-lg"
    >
      <div className="relative aspect-square overflow-hidden bg-stone-100">
        <Image
          src={product.images[0]}
          alt={product.title}
          fill
          sizes="(max-width: 768px) 50vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          <Badge tone={product.category === "DASHAIN" ? "red" : product.category === "TIHAR" ? "purple" : "amber"}>
            {product.category === "BOTH" ? "Dashain + Tihar" : product.category}
          </Badge>
          {lowStock && !outOfStock && (
            <Badge tone="amber">Only {product.stock} left</Badge>
          )}
        </div>
        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-stone-900/50 text-sm font-bold text-white">
            Sold out for the festival
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-4">
        <h3 className="font-bold text-stone-900 group-hover:text-red-700">{product.title}</h3>
        <Stars rating={product.rating} count={product.reviewCount} />
        <div className="mt-auto pt-2">
          <PriceTag price={product.price} comparePrice={product.comparePrice} />
        </div>
      </div>
    </Link>
  );
}