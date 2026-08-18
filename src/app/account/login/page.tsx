"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/store/auth";
import { useCartStore } from "@/store/cart";
import { Button, Input, Alert } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const sp = useSearchParams();
  const setUser = useAuthStore((s) => s.setUser);
  const fetchCart = useCartStore((s) => s.fetch);

  const [form, setForm] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Login failed");
        return;
      }
      setUser(data.user);
      await fetchCart();
      router.push(sp.get("next") ?? "/account");
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-black text-stone-900">Welcome back</h1>
      <p className="mt-1 text-sm text-stone-500">Log in to track orders and reorder faster.</p>
      {error && <div className="mt-4"><Alert tone="error">{error}</Alert></div>}
      <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl border border-stone-200 bg-white p-6">
        <Input
          label="Email"
          type="email"
          required
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <Input
          label="Password"
          type="password"
          required
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <Button type="submit" size="lg" className="w-full" loading={busy}>
          Log in
        </Button>
        <div className="text-center text-sm">
          <Link href="/account/forgot-password" className="font-semibold text-red-700 hover:underline">
            Forgot password?
          </Link>
        </div>
      </form>
      <p className="mt-4 text-center text-sm text-stone-600">
        New here?{" "}
        <Link href="/account/register" className="font-bold text-red-700 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}