"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { Badge, Alert, Button, formatNPR, cn } from "@/components/ui";
import { ORDER_STATUSES, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from "@/lib/constants";

type OrderDetail = {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  email: string | null;
  city: string;
  street: string;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  notes: string | null;
  gatewayRef: string | null;
  createdAt: string;
  statusHistory: { status: string; at: string }[];
  items: {
    id: string;
    itemType: string;
    title: string;
    size: string | null;
    color: string | null;
    quantity: number;
    unitPrice: number;
    designImage: string | null;
    designNotes: string | null;
  }[];
};

const TONES: Record<string, "stone" | "red" | "amber" | "green" | "sky" | "purple"> = {
  PENDING_PAYMENT: "amber",
  RECEIVED: "sky",
  PRINTING: "purple",
  SHIPPED: "amber",
  DELIVERED: "green",
  CANCELLED: "stone",
};

export default function AdminOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [changing, setChanging] = useState<string | null>(null);

  async function load() {
    try {
      const res = await fetch(`/api/orders/${params.id}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Order not found");
        setOrder(null);
      } else {
        setOrder(data.order);
      }
    } catch {
      setError("Could not load order");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch-on-mount; load() only calls setState after await
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  async function setStatus(next: string) {
    if (next === order?.orderStatus) return;
    setChanging(next);
    setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${order!.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not update status");
        return;
      }
      await load();
    } catch {
      setError("Network error");
    } finally {
      setChanging(null);
    }
  }

  if (loading) {
    return <p className="py-10 text-center text-stone-500">Loading order…</p>;
  }
  if (!order) {
    return <Alert tone="error">{error ?? "Order not found"}</Alert>;
  }

  const statusIndex = ORDER_STATUSES.indexOf(
    order.orderStatus as (typeof ORDER_STATUSES)[number]
  );
  const nextStatus = ORDER_STATUSES[statusIndex + 1];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/admin/orders" className="text-sm font-semibold text-stone-500 hover:text-stone-900">
            ← Order queue
          </Link>
          <h2 className="mt-1 text-2xl font-black text-stone-900">Order {order.orderNumber}</h2>
          <p className="text-sm text-stone-500">
            {new Date(order.createdAt).toLocaleString("en-NP", { dateStyle: "long", timeStyle: "short" })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={TONES[order.orderStatus] ?? "stone"}>
            {ORDER_STATUS_LABELS[order.orderStatus] ?? order.orderStatus}
          </Badge>
          <Badge tone="purple">{PAYMENT_METHOD_LABELS[order.paymentMethod]} · {order.paymentStatus}</Badge>
          {order.gatewayRef && (
            <Badge tone="stone">ref: {order.gatewayRef.slice(0, 12)}…</Badge>
          )}
        </div>
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      {/* Status workflow */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6">
        <h3 className="font-black text-stone-900">Update status</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {ORDER_STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              disabled={changing !== null}
              className={cn(
                "rounded-lg border px-3.5 py-2 text-sm font-bold disabled:opacity-50",
                s === order.orderStatus
                  ? "border-red-700 bg-red-700 text-white"
                  : s === "CANCELLED"
                    ? "border-stone-300 text-stone-500 hover:bg-stone-100"
                    : "border-stone-300 text-stone-700 hover:bg-stone-100"
              )}
            >
              {changing === s ? "…" : ORDER_STATUS_LABELS[s]}
            </button>
          ))}
        </div>
        {nextStatus && (
          <Button
            className="mt-4"
            loading={changing !== null}
            onClick={() => setStatus(nextStatus)}
          >
            Advance to {ORDER_STATUS_LABELS[nextStatus]}
          </Button>
        )}
        {order.orderStatus === "CANCELLED" && (
          <p className="mt-3 text-xs text-stone-400">
            Stock was restored to products on cancellation.
          </p>
        )}
      </section>

      {/* Items — custom designs need art review */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6">
        <h3 className="font-black text-stone-900">Items</h3>
        <div className="mt-4 divide-y divide-stone-100">
          {order.items.map((i) => (
            <div key={i.id} className="flex flex-col gap-3 py-4 sm:flex-row">
              <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                <Image
                  src={i.designImage ?? "/products/fest-combo.svg"}
                  alt={i.title}
                  fill
                  sizes="112px"
                  className="object-cover"
                />
              </div>
              <div className="flex-1 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-stone-900">{i.title}</span>
                  {i.itemType === "CUSTOM" ? <Badge tone="purple">🎨 Custom — review art</Badge> : <Badge tone="sky">In-stock</Badge>}
                </div>
                <p className="mt-1 text-xs text-stone-500">
                  {i.size ? `Size ${i.size} · ` : ""}{i.color ?? ""} · Qty {i.quantity}
                </p>
                {i.designNotes && (
                  <p className="mt-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                    📝 {i.designNotes}
                  </p>
                )}
                {i.itemType === "CUSTOM" && i.designImage && (
                  <div className="mt-2 flex gap-2">
                    <a href={i.designImage} target="_blank" rel="noreferrer" className="text-xs font-bold text-red-700 hover:underline">
                      Open full artwork ↗
                    </a>
                  </div>
                )}
              </div>
              <div className="text-right text-sm">
                <p className="font-bold">{formatNPR(i.unitPrice * i.quantity)}</p>
                <p className="text-xs text-stone-400">Rs {i.unitPrice} each</p>
              </div>
            </div>
          ))}
        </div>
        <dl className="mt-4 space-y-1.5 border-t border-stone-100 pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-stone-500">Subtotal</dt><dd>{formatNPR(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-stone-500">Delivery</dt><dd>{formatNPR(order.deliveryFee)}</dd></div>
          <div className="flex justify-between text-base font-black"><dt>Total</dt><dd className="text-red-700">{formatNPR(order.total)}</dd></div>
        </dl>
      </section>

      {/* Customer + delivery */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-stone-200 bg-white p-6 text-sm">
          <h3 className="font-black text-stone-900">Customer</h3>
          <p className="mt-3"><span className="text-stone-500">Name:</span> {order.customerName}</p>
          <p><span className="text-stone-500">Phone:</span> <a href={`tel:${order.phone}`} className="font-semibold text-red-700">{order.phone}</a></p>
          {order.email && <p><span className="text-stone-500">Email:</span> {order.email}</p>}
          {order.notes && (
            <p className="mt-3 rounded-lg bg-stone-50 px-3 py-2 text-stone-600">📝 {order.notes}</p>
          )}
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-6 text-sm">
          <h3 className="font-black text-stone-900">Delivery</h3>
          <p className="mt-3">{order.street}</p>
          <p className="font-semibold">{order.city}</p>
          <p className="mt-2 text-xs text-stone-400">
            Delivery zone limited to Kathmandu / Bhaktapur / Lalitpur.
          </p>
        </div>
      </section>
    </div>
  );
}