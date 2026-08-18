"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatNPR, Badge, Skeleton, cn } from "@/components/ui";
import { ORDER_STATUSES, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from "@/lib/constants";

type AdminOrder = {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  city: string;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  total: number;
  itemCount: number;
  hasCustom: boolean;
  createdAt: string;
};

const STATUS_TONE: Record<string, "stone" | "red" | "amber" | "green" | "sky" | "purple"> = {
  PENDING_PAYMENT: "amber",
  RECEIVED: "sky",
  PRINTING: "purple",
  SHIPPED: "amber",
  DELIVERED: "green",
  CANCELLED: "stone",
};

export default function AdminOrdersPage() {
  const [status, setStatus] = useState("");
  const [custom, setCustom] = useState(false);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (custom) params.set("custom", "1");
    if (q) params.set("q", q);
    params.set("page", String(page));
    fetch(`/api/admin/orders?${params}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        setOrders(d.orders ?? []);
        setTotal(d.total ?? 0);
        setHasMore(d.hasMore ?? false);
      })
      .catch(() => !cancelled && setOrders([]));
    return () => {
      cancelled = true;
    };
  }, [status, custom, q, page]);

  const pendingCustom = orders?.filter((o) => o.hasCustom && ["RECEIVED", "PRINTING"].includes(o.orderStatus)).length ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-black text-stone-900">Order queue</h2>
        <div className="flex items-center gap-3 text-sm">
          {pendingCustom > 0 && (
            <Badge tone="purple">🎨 {pendingCustom} custom design{pendingCustom !== 1 ? "s" : ""} awaiting review</Badge>
          )}
          <span className="text-stone-400">{total} orders</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => { setStatus(""); setPage(1); }}
          className={cn("rounded-full border px-3 py-1.5 text-xs font-bold", !status ? "border-red-700 bg-red-700 text-white" : "border-stone-300 bg-white text-stone-600")}
        >
          All
        </button>
        {ORDER_STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => { setStatus(s); setPage(1); }}
            className={cn("rounded-full border px-3 py-1.5 text-xs font-bold", status === s ? "border-red-700 bg-red-700 text-white" : "border-stone-300 bg-white text-stone-600")}
          >
            {ORDER_STATUS_LABELS[s]}
          </button>
        ))}
        <button
          onClick={() => { setCustom(!custom); setPage(1); }}
          className={cn("rounded-full border px-3 py-1.5 text-xs font-bold", custom ? "border-purple-700 bg-purple-700 text-white" : "border-stone-300 bg-white text-stone-600")}
        >
          🎨 Custom only
        </button>
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }}
          placeholder="Search order #, name, phone…"
          className="ml-auto w-56 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-200"
        />
      </div>

      {orders === null ? (
        <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : orders.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-stone-300 p-10 text-center text-sm text-stone-500">
          No orders match these filters.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs font-bold uppercase tracking-wide text-stone-400">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-stone-50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/orders/${o.orderNumber}`} className="font-bold text-red-700 hover:underline">
                      {o.orderNumber}
                    </Link>
                    <div className="flex items-center gap-1.5 text-xs text-stone-400">
                      {new Date(o.createdAt).toLocaleString("en-NP", { dateStyle: "medium", timeStyle: "short" })}
                      {o.hasCustom && <Badge tone="purple">🎨 custom</Badge>}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-stone-800">{o.customerName}</p>
                    <p className="text-xs text-stone-400">{o.phone} · {o.city} · {o.itemCount} it</p>
                  </td>
                  <td className="px-4 py-3 font-bold">{formatNPR(o.total)}</td>
                  <td className="px-4 py-3">
                    <p className="text-xs font-semibold">{PAYMENT_METHOD_LABELS[o.paymentMethod]}</p>
                    <p className={cn("text-xs", o.paymentStatus === "PAID" || o.paymentStatus === "COD" ? "text-green-700" : o.paymentStatus === "REFUNDED" ? "text-stone-400" : "text-amber-600")}>
                      {o.paymentStatus}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={STATUS_TONE[o.orderStatus] ?? "stone"}>{ORDER_STATUS_LABELS[o.orderStatus] ?? o.orderStatus}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(hasMore || page > 1) && (
        <div className="flex items-center justify-center gap-4">
          <button
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-semibold disabled:opacity-40"
          >
            ← Prev
          </button>
          <span className="text-sm text-stone-400">Page {page}</span>
          <button
            disabled={!hasMore}
            onClick={() => setPage(page + 1)}
            className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-semibold disabled:opacity-40"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}