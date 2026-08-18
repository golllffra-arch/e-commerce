"use client";

import { useState } from "react";
import { useAuthStore } from "@/store/auth";
import { Button, Stars, Alert } from "@/components/ui";

type ReviewType = {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  user: { name: string };
};

export function ReviewSection({
  slug,
  initialReviews,
  rating,
  reviewCount,
}: {
  slug: string;
  initialReviews: ReviewType[];
  rating: number | null;
  reviewCount: number;
}) {
  const user = useAuthStore((s) => s.user);
  const [reviews, setReviews] = useState(initialReviews);
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/products/${slug}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: stars, comment }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not submit review");
        return;
      }
      setReviews((r) => [data.review, ...r]);
      setComment("");
      setDone(true);
    } catch {
      setError("Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-12">
      <h2 className="text-xl font-black text-stone-900">
        Reviews <span className="text-sm font-semibold text-stone-400">({reviewCount})</span>
      </h2>
      <div className="mt-2">
        <Stars rating={rating} count={reviewCount} />
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_2fr]">
        {user ? (
          <form onSubmit={submit} className="rounded-2xl border border-stone-200 bg-white p-6 h-fit">
            <h3 className="font-bold text-stone-900">Wore it this festival?</h3>
            <div className="mt-3 flex flex-wrap gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setStars(n)}
                  className={n <= stars ? "text-2xl text-amber-500" : "text-2xl text-stone-300"}
                  aria-label={`${n} stars`}
                >
                  ★
                </button>
              ))}
            </div>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="How did the print hold up? How was the fit?"
              className="mt-3 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-200"
              rows={3}
              maxLength={1000}
            />
            {error && <div className="mt-2"><Alert tone="error">{error}</Alert></div>}
            {done && (
              <div className="mt-2"><Alert tone="success">Thanks! Your review is live.</Alert></div>
            )}
            <Button type="submit" className="mt-3 w-full" loading={busy}>
              Post Review
            </Button>
          </form>
        ) : (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-sm text-stone-500 h-fit">
            Wore it?{" "}
            <a href="/account/login" className="font-bold text-red-700 hover:underline">
              Log in
            </a>{" "}
            to leave a review.
          </div>
        )}

        <div className="space-y-4">
          {reviews.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-stone-300 p-6 text-sm text-stone-500">
              No reviews yet — be the first to review this design.
            </p>
          ) : (
            reviews.map((r) => (
              <article key={r.id} className="rounded-2xl border border-stone-200 bg-white p-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-bold text-stone-900">{r.user.name}</span>
                  <span className="text-xs text-stone-400">
                    {new Date(r.createdAt).toLocaleDateString("en-NP", { dateStyle: "medium" })}
                  </span>
                </div>
                <div className="mt-1 text-amber-500" aria-label={`${r.rating} out of 5`}>
                  {"★".repeat(r.rating)}
                  <span className="text-stone-300">{"★".repeat(5 - r.rating)}</span>
                </div>
                {r.comment && <p className="mt-2 text-sm text-stone-600">{r.comment}</p>}
              </article>
            ))
          )}
        </div>
      </div>
    </section>
  );
}