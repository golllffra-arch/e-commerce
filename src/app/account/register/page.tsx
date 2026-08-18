"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth";
import { useCartStore } from "@/store/cart";
import { Button, Input, Alert } from "@/components/ui";

type Errors = Partial<Record<"name" | "email" | "phone" | "password", string>>;

export default function RegisterPage() {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const fetchCart = useCartStore((s) => s.fetch);

  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  function validate(): Errors {
    const e: Errors = {};
    if (form.name.trim().length < 2) e.name = "Enter your name";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = "Enter a valid email";
    if (form.phone.trim() && !/^9[78]\d{8}$/.test(form.phone.trim())) e.phone = "Enter a valid Nepali mobile";
    if (form.password.length < 8) e.password = "At least 8 characters";
    return e;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const v = validate();
    setErrors(v);
    if (Object.keys(v).length > 0) return;
    setBusy(true);
    setServerError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error ?? "Could not create account");
        return;
      }
      setUser(data.user);
      await fetchCart();
      router.push("/account");
    } catch {
      setServerError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-black text-stone-900">Create your account</h1>
      <p className="mt-1 text-sm text-stone-500">
        Faster checkout, order tracking and reorder in one tap.
      </p>
      {serverError && <div className="mt-4"><Alert tone="error">{serverError}</Alert></div>}
      <form onSubmit={submit} noValidate className="mt-6 space-y-4 rounded-2xl border border-stone-200 bg-white p-6">
        <Input label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} />
        <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
        <Input
          label="Mobile number (optional)"
          placeholder="98XXXXXXXX"
          inputMode="tel"
          maxLength={10}
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/[^\d]/g, "") })}
          error={errors.phone}
        />
        <Input
          label="Password"
          type="password"
          placeholder="At least 8 characters"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          error={errors.password}
        />
        <Button type="submit" size="lg" className="w-full" loading={busy}>
          Create account
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-stone-600">
        Already have an account?{" "}
        <Link href="/account/login" className="font-bold text-red-700 hover:underline">Log in</Link>
      </p>
    </div>
  );
}