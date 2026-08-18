"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCartStore } from "@/store/cart";
import { useAuthStore } from "@/store/auth";
import { Button, Input, Select, Textarea, Alert, cn, formatNPR } from "@/components/ui";
import { CITIES, FREE_DELIVERY_THRESHOLD, PAYMENT_METHOD_LABELS } from "@/lib/constants";

const PAYMENT_METHODS = [
  { value: "COD", icon: "💵", blurb: "Pay in cash when your tees arrive" },
  { value: "ESEWA", icon: "🟣", blurb: "Pay instantly via eSewa wallet" },
  { value: "KHALTI", icon: "🟦", blurb: "Pay instantly via Khalti wallet" },
];

type Errors = Partial<Record<"customerName" | "phone" | "email" | "city" | "street", string>>;

export default function CheckoutPage() {
  const router = useRouter();
  const sp = useSearchParams();
  const { items, subtotal, count, loading, apply, fetch: fetchCart } = useCartStore();
  const user = useAuthStore((s) => s.user);

  const [form, setForm] = useState({
    customerName: "",
    phone: "",
    email: "",
    city: "",
    street: "",
    notes: "",
  });
  const [payment, setPayment] = useState("COD");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const [prevUser, setPrevUser] = useState(user);
  if (user && user !== prevUser) {
    setPrevUser(user);
    setForm((f) => ({
      ...f,
      customerName: f.customerName || user.name,
      email: f.email || user.email || "",
      ...(user.phone ? { phone: f.phone || user.phone } : {}),
    }));
  }

  if (!loading && count === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="text-5xl">🛒</div>
        <h1 className="mt-4 text-2xl font-black">Your cart is empty</h1>
        <button onClick={() => router.push("/products")} className="mt-6 rounded-xl bg-red-700 px-6 py-3 font-bold text-white">
          Shop festival designs
        </button>
      </div>
    );
  }

  const deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : CITIES.find((c) => c.name === form.city)?.deliveryFee ?? null;

  function validate(): Errors {
    const e: Errors = {};
    if (form.customerName.trim().length < 2) e.customerName = "Enter your full name";
    if (!/^9[78]\d{8}$/.test(form.phone.trim())) e.phone = "Enter a valid Nepali mobile (98XXXXXXXX)";
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = "Enter a valid email";
    if (!form.city) e.city = "Select your delivery city";
    if (form.street.trim().length < 5) e.street = "Enter your full address (street, ward, landmark)";
    return e;
  }

  async function placeOrder() {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setBusy(true);
    setServerError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, paymentMethod: payment }),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error ?? "Could not place the order. Please check your details.");
        if (Array.isArray(data.items)) fetchCart();
        return;
      }

      apply({ items: [], subtotal: 0, count: 0 });
      const orderNumber = data.order.orderNumber;

      if (payment === "COD") {
        router.push(`/orders/${orderNumber}?placed=1`);
        return;
      }
      if (payment === "ESEWA") {
        const init = await fetch("/api/payments/esewa/initiate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderNumber }),
        });
        const initData = await init.json();
        if (!init.ok) {
          setServerError(initData.error ?? "eSewa could not start. Try COD instead.");
          return;
        }
        const formEl = document.createElement("form");
        formEl.method = "POST";
        formEl.action = initData.actionUrl;
        for (const [k, v] of Object.entries(initData.fields)) {
          const input = document.createElement("input");
          input.type = "hidden";
          input.name = k;
          input.value = String(v);
          formEl.appendChild(input);
        }
        document.body.appendChild(formEl);
        formEl.submit();
        return;
      }
      if (payment === "KHALTI") {
        const init = await fetch("/api/payments/khalti/initiate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderNumber }),
        });
        const initData = await init.json();
        if (!init.ok) {
          setServerError(initData.error ?? "Khalti could not start. Try COD instead.");
          return;
        }
        window.location.href = initData.paymentUrl;
        return;
      }
    } catch {
      setServerError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-black text-stone-900">Checkout</h1>
      {!user && (
        <p className="mt-2 text-sm text-stone-500">
          Checking out as guest.{" "}
          <a href="/account/login" className="font-bold text-red-700 hover:underline">
            Log in
          </a>{" "}
          to track orders from your account.
        </p>
      )}

      {sp.get("payment") === "failed" && (
        <div className="mt-4">
          <Alert tone="warning">
            Payment didn&apos;t go through. No money has been taken — your order is still pending. You can retry or pay on delivery.
          </Alert>
        </div>
      )}
      {serverError && (
        <div className="mt-4">
          <Alert tone="error">{serverError}</Alert>
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-stone-200 bg-white p-6">
            <h2 className="font-black text-stone-900">1 · Delivery details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Input
                label="Full name"
                placeholder="e.g. Sita Gurung"
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                error={errors.customerName}
              />
              <Input
                label="Mobile number"
                placeholder="98XXXXXXXX"
                inputMode="tel"
                maxLength={10}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/[^\d]/g, "") })}
                error={errors.phone}
              />
            </div>
            <div className="mt-4">
              <Input
                label="Email (for order updates, optional)"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                error={errors.email}
              />
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-[240px_1fr]">
              <Select
                label="Delivery city"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                error={errors.city}
              >
                <option value="" disabled>Select city</option>
                {CITIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} — Rs {c.deliveryFee}
                  </option>
                ))}
              </Select>
              <Input
                label="Street / ward / landmark"
                placeholder="e.g. Jhamsikhel, Ward 3, near the old plaza"
                value={form.street}
                onChange={(e) => setForm({ ...form, street: e.target.value })}
                error={errors.street}
              />
            </div>
            <div className="mt-4">
              <Textarea
                label="Order notes (optional)"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Special requests for printing or delivery…"
                rows={2}
                maxLength={500}
              />
            </div>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-6">
            <h2 className="font-black text-stone-900">2 · Payment method</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m.value}
                  onClick={() => setPayment(m.value)}
                  className={cn(
                    "rounded-xl border-2 p-4 text-left transition-colors",
                    payment === m.value
                      ? "border-red-700 bg-red-50"
                      : "border-stone-200 bg-white hover:border-stone-400"
                  )}
                >
                  <span className="text-2xl">{m.icon}</span>
                  <p className="mt-1 font-bold text-stone-900">{PAYMENT_METHOD_LABELS[m.value]}</p>
                  <p className="mt-0.5 text-xs text-stone-500">{m.blurb}</p>
                </button>
              ))}
            </div>
            {payment !== "COD" && (
              <p className="mt-3 text-xs text-amber-800">
                You&apos;ll be taken to {payment === "ESEWA" ? "eSewa" : "Khalti"} to complete payment. Your order is reserved until payment is done.
              </p>
            )}
          </section>
        </div>

        <aside className="h-fit rounded-2xl border border-stone-200 bg-white p-6">
          <h2 className="font-black text-stone-900">Order summary</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3">
                <span className="text-stone-600">
                  {i.quantity}× {i.title}
                  {i.size ? ` (${i.size})` : ""}
                </span>
                <span className="shrink-0 font-semibold">{formatNPR(i.unitPrice * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-stone-200 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-stone-500">Subtotal</dt>
              <dd>{formatNPR(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone-500">Delivery ({form.city || "—"})</dt>
              <dd className="font-semibold">
                {deliveryFee === null ? (
                  <span className="text-stone-400">select city</span>
                ) : deliveryFee === 0 ? (
                  <span className="font-bold text-green-700">FREE</span>
                ) : (
                  formatNPR(deliveryFee)
                )}
              </dd>
            </div>
            <div className="flex justify-between border-t border-stone-200 pt-3 text-base font-black">
              <dt>Total</dt>
              <dd className="text-red-700">
                {deliveryFee === null ? formatNPR(subtotal) : formatNPR(subtotal + deliveryFee)}
              </dd>
            </div>
          </dl>
          {subtotal < FREE_DELIVERY_THRESHOLD && (
            <p className="mt-2 text-xs text-stone-400">
              Add Rs {(FREE_DELIVERY_THRESHOLD - subtotal).toLocaleString("en-IN")} more for free delivery.
            </p>
          )}
          <Button size="lg" className="mt-5 w-full" loading={busy} onClick={placeOrder}>
            {payment === "COD" ? "Place Order — Pay on Delivery" : `Pay with ${PAYMENT_METHOD_LABELS[payment]}`}
          </Button>
        </aside>
      </div>
    </div>
  );
}