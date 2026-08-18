"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatNPR, Skeleton, Badge, Alert } from "@/components/ui";
import { ORDER_STATUS_LABELS } from "@/lib/constants";

type Stats = {
  revenue: number;
  orderCount: number;
  activeOrderCount: number;
  avgOrderValue: number;
  customCount: { qty: number; revenue: number };
  byStatus: Record<string, number>;
  byMethod: Record<string, number>;
  topProducts: { title: string; qty: number; revenue: number }[];
  daily: { date: string; revenue: number; orders: number }[];
  lowStock: { id: string; title: string; stock: number; slug: string }[];
};

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState("30"); // days

  useEffect(() => {
    const from = new Date(Date.now() - Number(range) * 86400000).toISOString();
    fetch(`/api/admin/stats?from=${encodeURIComponent(from)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setStats(d);
      })
      .catch(() => setError("Could not load stats"));
  }, [range]);

  if (error) return <Alert tone="error">{error}</Alert>;
  if (!stats) {
    return (
      <div className="grid gap-4 md:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
    );
  }

  const maxDaily = Math.max(...stats.daily.map((d) => d.revenue), 1);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-black text-stone-900">Festival sales</h2>
        <select
          value={range}
          onChange={(e) => setRange(e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm"
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Revenue" value={formatNPR(stats.revenue)} />
        <StatCard label="Orders" value={String(stats.orderCount)} />
        <StatCard label="Avg order value" value={formatNPR(stats.avgOrderValue)} />
        <StatCard label="Custom designs sold" value={String(stats.customCount.qty)} sub={`${formatNPR(stats.customCount.revenue)} revenue`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-stone-200 bg-white p-6">
          <h3 className="font-black text-stone-900">Orders by status</h3>
          <div className="mt-4 space-y-2">
            {Object.entries(stats.byStatus).map(([status, count]) => (
              <div key={status} className="flex items-center justify-between text-sm">
                <span className="text-stone-600">{ORDER_STATUS_LABELS[status] ?? status}</span>
                <div className="flex items-center gap-3">
                  <div className="h-2 w-40 overflow-hidden rounded-full bg-stone-100">
                    <div
                      className="h-full rounded-full bg-red-700"
                      style={{ width: `${stats.orderCount ? (count / stats.orderCount) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="w-8 text-right font-bold">{count}</span>
                </div>
              </div>
            ))}
            {Object.keys(stats.byStatus).length === 0 && (
              <p className="text-sm text-stone-400">No orders in this period.</p>
            )}
          </div>
          <h3 className="mt-6 font-black text-stone-900">By payment method</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {Object.entries(stats.byMethod).map(([m, c]) => (
              <Badge key={m} tone="purple">{m} · {c}</Badge>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-stone-200 bg-white p-6">
          <h3 className="font-black text-stone-900">Top designs</h3>
          <div className="mt-4 space-y-3">
            {stats.topProducts.map((p, i) => (
              <div key={p.title} className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate text-stone-700">
                  {i + 1}. {p.title} <span className="text-stone-400">×{p.qty}</span>
                </span>
                <span className="shrink-0 font-bold">{formatNPR(p.revenue)}</span>
              </div>
            ))}
            {stats.topProducts.length === 0 && (
              <p className="text-sm text-stone-400">No sales yet this period.</p>
            )}
          </div>
          <h3 className="mt-6 font-black text-stone-900">Low stock (≤10)</h3>
          <div className="mt-3 space-y-2">
            {stats.lowStock.map((p) => (
              <div key={p.id} className="flex items-center justify-between text-sm">
                <Link href={`/admin/products/${p.id}/edit`} className="truncate text-stone-700 hover:text-red-700 hover:underline">
                  {p.title}
                </Link>
                <Badge tone={p.stock === 0 ? "red" : "amber"}>{p.stock} left</Badge>
              </div>
            ))}
            {stats.lowStock.length === 0 && (
              <p className="text-sm text-stone-400">Stock looks healthy 🎉</p>
            )}
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-stone-200 bg-white p-6">
        <h3 className="font-black text-stone-900">Daily revenue</h3>
        <div className="mt-6 flex h-40 items-end gap-1">
          {stats.daily.map((d) => (
            <div key={d.date} className="group relative flex-1" title={`${d.date}: ${formatNPR(d.revenue)} (${d.orders} orders)`}>
              <div
                className="w-full rounded-t bg-red-700/80 transition-colors hover:bg-red-700"
                style={{ height: `${Math.max((d.revenue / maxDaily) * 100, 2)}%` }}
              />
            </div>
          ))}
          {stats.daily.length === 0 && <p className="text-sm text-stone-400">No data yet.</p>}
        </div>
        <div className="mt-2 flex justify-between text-[10px] text-stone-400">
          <span>{stats.daily[0]?.date}</span>
          <span>{stats.daily[stats.daily.length - 1]?.date}</span>
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5">
      <p className="text-xs font-bold uppercase tracking-wide text-stone-400">{label}</p>
      <p className="mt-1 text-2xl font-black text-stone-900">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-stone-500">{sub}</p>}
    </div>
  );
}