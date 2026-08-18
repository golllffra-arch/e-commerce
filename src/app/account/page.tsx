"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth";
import { Button, Badge, Alert, Input, Select, formatNPR } from "@/components/ui";
import { CITIES, ORDER_STATUS_LABELS } from "@/lib/constants";

type OrderSummary = {
  id: string;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  total: number;
  createdAt: string;
  items: { id: string; title: string; itemType: string; quantity: number; unitPrice: number; designImage: string | null }[];
};

type Address = {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  city: string;
  street: string;
  isDefault: boolean;
};

export default function AccountPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const status = useAuthStore((s) => s.status);
  const setUser = useAuthStore((s) => s.setUser);

  const [orders, setOrders] = useState<OrderSummary[] | null>(null);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addr, setAddr] = useState({ label: "Home", fullName: "", phone: "", city: "", street: "" });
  const [addrError, setAddrError] = useState<string | null>(null);
  const [addrBusy, setAddrBusy] = useState(false);

  useEffect(() => {
    if (status !== "authenticated") return;
    Promise.all([
      fetch("/api/orders/mine", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/account/addresses", { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([o, a]) => {
        setOrders(o.orders ?? []);
        setAddresses(a.addresses ?? []);
      })
      .catch(() => setOrdersError("Could not load your orders"));
  }, [status]);

  async function saveAddress(e: React.FormEvent) {
    e.preventDefault();
    setAddrBusy(true);
    setAddrError(null);
    try {
      const res = await fetch("/api/account/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addr),
      });
      const data = await res.json();
      if (!res.ok) {
        setAddrError(data.error ?? "Could not save address");
        return;
      }
      setAddresses((a) => [data.address, ...a]);
      setShowAddrForm(false);
    } catch {
      setAddrError("Network error");
    } finally {
      setAddrBusy(false);
    }
  }

  async function deleteAddress(id: string) {
    await fetch("/api/account/addresses", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setAddresses((a) => a.filter((x) => x.id !== id));
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/");
  }

  if (status === "loading") {
    return <div className="mx-auto max-w-4xl px-4 py-20 text-center text-stone-500">Loading account…</div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-black">Log in to view your account</h1>
        <Link href="/account/login" className="mt-6 inline-block rounded-xl bg-red-700 px-6 py-3 font-bold text-white">
          Log in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-stone-900">Namaste, {user.name.split(" ")[0]} 🙏</h1>
          <p className="mt-1 text-sm text-stone-500">
            {user.email} {user.phone ? `· ${user.phone}` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={logout}>Log out</Button>
        </div>
      </div>

      {/* Orders */}
      <section className="mt-10">
        <h2 className="text-xl font-black text-stone-900">Your orders</h2>
        {ordersError && <div className="mt-3"><Alert tone="error">{ordersError}</Alert></div>}
        {orders === null ? (
          <p className="mt-4 text-sm text-stone-400">Loading orders…</p>
        ) : orders.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500">
            No orders yet.{" "}
            <Link href="/products" className="font-bold text-red-700 hover:underline">
              Shop festival tees →
            </Link>
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {orders.map((o) => (
              <article key={o.id} className="rounded-2xl border border-stone-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <Link href={`/orders/${o.orderNumber}`} className="font-black text-stone-900 hover:text-red-700">
                      {o.orderNumber}
                    </Link>
                    <p className="text-xs text-stone-400">
                      {new Date(o.createdAt).toLocaleDateString("en-NP", { dateStyle: "medium" })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={o.orderStatus === "DELIVERED" ? "green" : o.orderStatus === "CANCELLED" ? "stone" : "amber"}>
                      {ORDER_STATUS_LABELS[o.orderStatus] ?? o.orderStatus}
                    </Badge>
                    <Badge tone="purple">{o.paymentMethod}</Badge>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-3 overflow-x-auto">
                  {o.items.map((i) => (
                    <div key={i.id} className="flex shrink-0 items-center gap-2 text-xs text-stone-600">
                      <div className="relative h-10 w-10 overflow-hidden rounded-lg bg-stone-100">
                        <Image src={i.designImage ?? "/products/fest-combo.svg"} alt="" fill sizes="40px" className="object-cover" />
                      </div>
                      <span className="max-w-32 truncate">{i.title} ×{i.quantity}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3 text-sm">
                  <span className="font-black text-stone-900">{formatNPR(o.total)}</span>
                  <Link href={`/orders/${o.orderNumber}`} className="font-bold text-red-700 hover:underline">
                    Track order →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Addresses */}
      <section className="mt-12">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black text-stone-900">Saved addresses</h2>
          <Button size="sm" variant="outline" onClick={() => setShowAddrForm(!showAddrForm)}>
            {showAddrForm ? "Cancel" : "+ Add address"}
          </Button>
        </div>

        {showAddrForm && (
          <form onSubmit={saveAddress} className="mt-4 grid gap-3 rounded-2xl border border-stone-200 bg-white p-5 sm:grid-cols-2">
            <Input label="Label" value={addr.label} onChange={(e) => setAddr({ ...addr, label: e.target.value })} />
            <Input label="Full name" required value={addr.fullName} onChange={(e) => setAddr({ ...addr, fullName: e.target.value })} />
            <Input label="Phone" required inputMode="tel" maxLength={10} value={addr.phone} onChange={(e) => setAddr({ ...addr, phone: e.target.value.replace(/[^\d]/g, "") })} />
            <Select label="City" required value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })}>
              <option value="" disabled>Select city</option>
              {CITIES.map((c) => (
                <option key={c.name} value={c.name}>{c.name}</option>
              ))}
            </Select>
            <div className="sm:col-span-2">
              <Input label="Street / ward / landmark" required value={addr.street} onChange={(e) => setAddr({ ...addr, street: e.target.value })} />
            </div>
            {addrError && <div className="sm:col-span-2"><Alert tone="error">{addrError}</Alert></div>}
            <div className="sm:col-span-2">
              <Button type="submit" className="w-full" loading={addrBusy}>Save address</Button>
            </div>
          </form>
        )}

        {addresses.length === 0 && !showAddrForm ? (
          <p className="mt-4 rounded-2xl border border-dashed border-stone-300 p-6 text-sm text-stone-500">
            No saved addresses yet. Save your usual delivery spot to check out faster.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {addresses.map((a) => (
              <div key={a.id} className="rounded-2xl border border-stone-200 bg-white p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900">{a.label}</span>
                  {a.isDefault && <Badge tone="green">Default</Badge>}
                </div>
                <p className="mt-1 text-stone-600">{a.fullName} · {a.phone}</p>
                <p className="text-stone-500">{a.street}, {a.city}</p>
                <button onClick={() => deleteAddress(a.id)} className="mt-2 text-xs font-semibold text-stone-400 hover:text-red-700">
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}