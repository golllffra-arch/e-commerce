"use client";

import Link from "next/link";
import Image from "next/image";
import { useCartStore } from "@/store/cart";
import { QtyStepper, Button, EmptyState, Badge, formatNPR } from "@/components/ui";
import { FREE_DELIVERY_THRESHOLD } from "@/lib/constants";

export default function CartPage() {
  const { items, subtotal, count, loading, apply } = useCartStore();
  const fetchCart = useCartStore((s) => s.fetch);

  async function updateQty(id: string, quantity: number) {
    const res = await fetch(`/api/cart/items/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity }),
    });
    if (res.ok) apply((await res.json()).cart);
    else fetchCart();
  }

  async function remove(id: string) {
    const res = await fetch(`/api/cart/items/${id}`, { method: "DELETE" });
    if (res.ok) apply((await res.json()).cart);
    else fetchCart();
  }

  if (!loading && count === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          emoji="🛒"
          title="Your cart is empty"
          subtitle="Festival stock sells fast — grab your Dashain and Tihar tees before they're gone."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/products" className="rounded-xl bg-red-700 px-5 py-3 text-sm font-bold text-white hover:bg-red-800">
                Shop Designs
              </Link>
              <Link href="/design-tool" className="rounded-xl border border-stone-300 px-5 py-3 text-sm font-bold text-stone-800 hover:bg-stone-100">
                Design Your Own
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-black text-stone-900">Your Cart</h1>
      {subtotal < FREE_DELIVERY_THRESHOLD && subtotal > 0 && (
        <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
          🚚 Add Rs {(FREE_DELIVERY_THRESHOLD - subtotal).toLocaleString("en-IN")} more for free delivery!
        </p>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-4 sm:flex-row"
            >
              <div className="relative h-32 w-32 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                <Image
                  src={item.image ?? item.designImage ?? "/products/fest-combo.svg"}
                  alt={item.title}
                  fill
                  sizes="128px"
                  className="object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-stone-900">{item.title}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-stone-500">
                      {item.itemType === "CUSTOM" ? (
                        <Badge tone="purple">Custom design</Badge>
                      ) : (
                        <Badge tone={item.title.includes("Dashain") || item.title.includes("Diyo") ? "red" : "sky"}>
                          In-stock design
                        </Badge>
                      )}
                      {item.size && <span>Size {item.size}</span>}
                      {item.color && <span>Colour: {item.color}</span>}
                    </div>
                    {item.designNotes && (
                      <p className="mt-1 max-w-md text-xs text-stone-400">📝 {item.designNotes}</p>
                    )}
                  </div>
                  <p className="shrink-0 font-bold text-stone-900">
                    {formatNPR(item.unitPrice * item.quantity)}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <QtyStepper
                    small
                    value={item.quantity}
                    max={item.stockLeft !== null ? Math.min(50, item.stockLeft) : 50}
                    onChange={(v) => updateQty(item.id, v)}
                  />
                  <button
                    onClick={() => remove(item.id)}
                    className="text-xs font-semibold text-stone-400 hover:text-red-700"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        <aside className="h-fit rounded-2xl border border-stone-200 bg-white p-6">
          <h2 className="font-black text-stone-900">Order summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-stone-500">Subtotal ({count} item{count !== 1 ? "s" : ""})</dt>
              <dd className="font-semibold">{formatNPR(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone-500">Delivery</dt>
              <dd className="font-semibold">
                {subtotal >= FREE_DELIVERY_THRESHOLD ? (
                  <span className="text-green-700">FREE</span>
                ) : (
                  "Calculated at checkout"
                )}
              </dd>
            </div>
            <div className="border-t border-stone-200 pt-2 text-base">
              <div className="flex justify-between">
                <dt className="font-bold text-stone-900">Total</dt>
                <dd className="font-black text-red-700">{formatNPR(subtotal)}</dd>
              </div>
            </div>
          </dl>
          <Link href="/checkout" className="mt-5 block w-full">
            <Button size="lg" className="w-full">Checkout →</Button>
          </Link>
          <p className="mt-3 text-center text-xs text-stone-400">
            Delivery to Kathmandu, Bhaktapur & Lalitpur only · eSewa · Khalti · COD
          </p>
        </aside>
      </div>
    </div>
  );
}