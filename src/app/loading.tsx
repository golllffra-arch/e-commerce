export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-24 text-center">
      <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-stone-200 border-t-red-700" />
      <p className="mt-4 text-sm font-semibold text-stone-500">Loading…</p>
    </div>
  );
}