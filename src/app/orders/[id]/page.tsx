"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/store/auth";
import { Button, Input, Alert, Badge, formatNPR } from "@/components/ui";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from "@/lib/constants";

type OrderData = {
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
  historyLabels: Record<string, string>;
  estimatedDelivery: { date: string; label: string } | null;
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

const STEP_ORDER = ["RECEIVED", "PRINTING", "SHIPPED", "DELIVERED"];

export default function OrderPage() {
  const params = useParams<{ id: string }>();
  const sp = useSearchParams();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const status = useAuthStore((s) => s.status);

  const [order, setOrder] = useState<OrderData | null>(null);
  const [phone, setPhone] = useState("");
  const [needPhone, setNeedPhone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reordering, setReordering] = useState(false);

  async function load(p?: string) {
    try {
      const qs = p ? `?phone=${encodeURIComponent(p)}` : "";
      const res = await fetch(`/api/orders/${params.id}${qs}`, { cache: "no-store" });
      if (res.status === 403) {
        setNeedPhone(true);
        setOrder(null);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Order not found");
        setOrder(null);
        return;
      }
      setOrder(data.order);
      setNeedPhone(false);
    } catch {
      setError("Could not load the order");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch-on-mount; load() only calls setState after await
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id, status]);

  async function reorder() {
    setReordering(true);
    try {
      const res = await fetch(`/api/orders/${params.id}/reorder`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not reorder");
        return;
      }
      router.push("/cart");
    } catch {
      setError("Could not reorder");
    } finally {
      setReordering(false);
    }
  }

  if (loading) {
    return <div className="mx-auto max-w-3xl px-4 py-20 text-center text-stone-500">Loading order…</div>;
  }

  if (needPhone) {
    return (
      <div className="mx-auto max-w-md px-4 py-20">
        <h1 className="text-2xl font-black text-stone-900">Track this order</h1>
        <p className="mt-2 text-sm text-stone-500">
          Orders are linked to the mobile number used at checkout. Enter it to view this order.
        </p>
        <div className="mt-5 space-y-4">
          <Input
            label="Mobile number"
            placeholder="98XXXXXXXX"
            inputMode="tel"
            maxLength={10}
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/[^\d]/g, ""))}
          />
          {error && <Alert tone="error">{error}</Alert>}
          <Button
            size="lg"
            className="w-full"
            disabled={phone.length !== 10}
            onClick={async () => {
              setLoading(true);
              setError(null);
              await load(phone);
            }}
          >
            View order
          </Button>
          <div className="text-center text-sm text-stone-500">
            Ordered from this browser? Items are already in your{" "}
            <Link href="/cart" className="font-bold text-red-700">cart state</Link> — try again after
            placing the order.
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="text-5xl">🤔</div>
        <h1 className="mt-4 text-2xl font-black">Order not found</h1>
        <p className="mt-2 text-sm text-stone-500">{error}</p>
        <Link href="/products" className="mt-6 inline-block rounded-xl bg-red-700 px-6 py-3 font-bold text-white">
          Back to shop
        </Link>
      </div>
    );
  }

  const stepIndex = STEP_ORDER.indexOf(order.orderStatus);
  const cancelled = order.orderStatus === "CANCELLED";
  const pendingPayment = order.paymentStatus === "PENDING" && order.paymentMethod !== "COD";

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      {sp.get("paid") === "1" && (
        <Alert tone="success">
          🎉 Payment received! Your order is confirmed and our print team has started on it.
        </Alert>
      )}
      {sp.get("placed") === "1" && (
        <Alert tone="success">
          🎉 Order placed! Your festival tees are lined up for printing. Track progress below.
        </Alert>
      )}

      <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-stone-900">
              Order {order.orderNumber}
            </h1>
            <p className="mt-1 text-sm text-stone-500">
              Placed {new Date(order.createdAt).toLocaleString("en-NP", { dateStyle: "medium", timeStyle: "short" })}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge tone={cancelled ? "stone" : pendingPayment ? "amber" : "green"}>
              {cancelled ? "Cancelled" : pendingPayment ? "Awaiting payment" : ORDER_STATUS_LABELS[order.orderStatus] ?? order.orderStatus}
            </Badge>
            <Badge tone="purple">{PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod}</Badge>
          </div>
        </div>

        {pendingPayment && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Payment pending. You can retry{" "}
            {order.paymentMethod === "ESEWA" ? "eSewa" : "Khalti"} from the checkout page, or contact us.
          </div>
        )}

        {/* Status timeline */}
        {!cancelled && (
          <div className="mt-8">
            <div className="flex items-center">
              {STEP_ORDER.map((s, i) => (
                <div key={s} className="flex flex-1 items-center last:flex-none">
                  <div className="flex flex-col items-center">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-sm font-bold ${
                        i <= stepIndex
                          ? "border-red-700 bg-red-700 text-white"
                          : "border-stone-300 bg-white text-stone-400"
                      }`}
                    >
                      {i < stepIndex ? "✓" : i + 1}
                    </div>
                    <span className={`mt-1.5 text-[11px] font-bold ${i <= stepIndex ? "text-red-700" : "text-stone-400"}`}>
                      {ORDER_STATUS_LABELS[s]}
                    </span>
                  </div>
                  {i < STEP_ORDER.length - 1 && (
                    <div className={`mx-2 h-0.5 flex-1 ${i < stepIndex ? "bg-red-700" : "bg-stone-200"}`} />
                  )}
                </div>
              ))}
            </div>
            <p className="mt-4 text-sm text-stone-500">
              {order.estimatedDelivery
                ? `${order.estimatedDelivery.label}: ${new Date(order.estimatedDelivery.date).toLocaleDateString("en-NP", { dateStyle: "full" })}`
                : "Delivered — enjoy your festival tees! 🪁🪔"}
            </p>
            {order.statusHistory.length > 1 && (
              <div className="mt-6 space-y-2 border-t border-stone-100 pt-4">
                {[...order.statusHistory].reverse().map((h, i) => (
                  <div key={i} className="flex items-center gap-3 text-sm">
                    <span className="h-1.5 w-1.5 rounded-full bg-stone-300" />
                    <span className="font-semibold text-stone-600">
                      {order.historyLabels[h.status] ?? h.status}
                    </span>
                    <span className="text-xs text-stone-400">
                      {new Date(h.at).toLocaleString("en-NP", { dateStyle: "short", timeStyle: "short" })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Items */}
        <div className="mt-8 divide-y divide-stone-100 border-t border-stone-100">
          {order.items.map((i) => (
            <div key={i.id} className="flex gap-4 py-4">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                <Image
                  src={i.designImage ?? `/products/${i.title.includes("Tihar") || i.title.includes("Diyo") || i.title.includes("Rangoli") || i.title.includes("Laxmi") || i.title.includes("Owl") ? "tihar-diyo" : "dashain-tika"}.svg`}
                  alt={i.title}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              </div>
              <div className="flex flex-1 justify-between gap-3 text-sm">
                <div>
                  <p className="font-bold text-stone-900">{i.title}</p>
                  <p className="text-xs text-stone-500">
                    {i.itemType === "CUSTOM" ? "Custom design" : "In-stock design"}
                    {i.size ? ` · Size ${i.size}` : ""}
                    {i.color ? ` · ${i.color}` : ""}
                  </p>
                  {i.designNotes && (
                    <p className="mt-1 text-xs text-stone-400">📝 {i.designNotes}</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-semibold">{formatNPR(i.unitPrice * i.quantity)}</p>
                  <p className="text-xs text-stone-400">× {i.quantity}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Totals + delivery */}
        <dl className="mt-4 space-y-2 border-t border-stone-100 pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-stone-500">Subtotal</dt><dd>{formatNPR(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-stone-500">Delivery ({order.city})</dt><dd>{order.deliveryFee === 0 ? <span className="font-bold text-green-700">FREE</span> : formatNPR(order.deliveryFee)}</dd></div>
          <div className="flex justify-between text-base font-black"><dt>Total</dt><dd className="text-red-700">{formatNPR(order.total)}</dd></div>
        </dl>

        <div className="mt-5 rounded-xl bg-stone-50 p-4 text-sm text-stone-600">
          <p className="font-bold text-stone-800">Deliver to</p>
          <p>{order.customerName} · {order.phone}</p>
          <p>{order.street}, {order.city}</p>
          {order.notes && <p className="mt-2 text-stone-500">📝 {order.notes}</p>}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {user && (
            <Button variant="outline" loading={reordering} onClick={reorder}>
              🔁 Re-order
            </Button>
          )}
          <Link href="/products" className="inline-flex items-center rounded-lg border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-100">
            Continue shopping
          </Link>
        </div>
      </div>
    </div>
  );
}