import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <div className="text-6xl" aria-hidden>🪔</div>
      <h1 className="mt-4 text-3xl font-black text-stone-900">This page went on holiday</h1>
      <p className="mt-2 text-sm text-stone-500">
        The page you&apos;re looking for doesn&apos;t exist — but the festival tees do.
      </p>
      <Link
        href="/products"
        className="mt-8 inline-block rounded-xl bg-red-700 px-6 py-3 font-bold text-white hover:bg-red-800"
      >
        Shop festival designs
      </Link>
    </div>
  );
}