"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Input, Alert } from "@/components/ui";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [devUrl, setDevUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    setDevUrl(null);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong");
        return;
      }
      setMessage(data.message ?? "Reset link sent.");
      setDevUrl(data.devResetUrl ?? null);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-black text-stone-900">Reset password</h1>
      <p className="mt-1 text-sm text-stone-500">
        Enter your account email and we&apos;ll send a reset link.
      </p>
      {error && <div className="mt-4"><Alert tone="error">{error}</Alert></div>}
      {message && <div className="mt-4"><Alert tone="success">{message}</Alert></div>}
      {devUrl && (
        <div className="mt-4">
          <Alert tone="info">
            Development mode:{" "}
            <a href={devUrl} className="break-all font-bold underline">
              {devUrl}
            </a>
          </Alert>
        </div>
      )}
      <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl border border-stone-200 bg-white p-6">
        <Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Button type="submit" size="lg" className="w-full" loading={busy}>
          Send reset link
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-stone-600">
        Remembered it?{" "}
        <Link href="/account/login" className="font-bold text-red-700 hover:underline">Log in</Link>
      </p>
    </div>
  );
}