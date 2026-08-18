"use client";

export { formatNPR } from "@/lib/utils";

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
};

export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      className={cn("animate-spin text-current", className)}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" && "px-3 py-1.5 text-sm",
        size === "md" && "px-4 py-2.5 text-sm",
        size === "lg" && "px-6 py-3.5 text-base",
        variant === "primary" && "bg-red-700 text-white hover:bg-red-800 shadow-sm",
        variant === "secondary" && "bg-amber-500 text-black hover:bg-amber-400",
        variant === "outline" && "border border-stone-300 text-stone-800 hover:bg-stone-100",
        variant === "ghost" && "text-stone-700 hover:bg-stone-100",
        variant === "danger" && "bg-stone-900 text-white hover:bg-stone-700",
        className
      )}
      {...props}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function Input({
  label,
  error,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }) {
  return (
    <label className="block">
      {label && <span className="mb-1 block text-sm font-medium text-stone-700">{label}</span>}
      <input
        className={cn(
          "w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2",
          error
            ? "border-red-400 focus:ring-red-300"
            : "border-stone-300 focus:border-red-500 focus:ring-red-200",
          className
        )}
        {...props}
      />
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

export function Select({
  label,
  error,
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string }) {
  return (
    <label className="block">
      {label && <span className="mb-1 block text-sm font-medium text-stone-700">{label}</span>}
      <select
        className={cn(
          "w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-stone-900 focus:outline-none focus:ring-2",
          error
            ? "border-red-400 focus:ring-red-300"
            : "border-stone-300 focus:border-red-500 focus:ring-red-200",
          className
        )}
        {...props}
      >
        {children}
      </select>
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

export function Textarea({
  label,
  error,
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string }) {
  return (
    <label className="block">
      {label && <span className="mb-1 block text-sm font-medium text-stone-700">{label}</span>}
      <textarea
        className={cn(
          "w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2",
          error
            ? "border-red-400 focus:ring-red-300"
            : "border-stone-300 focus:border-red-500 focus:ring-red-200",
          className
        )}
        {...props}
      />
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

export function Alert({
  tone = "info",
  children,
}: {
  tone?: "info" | "error" | "success" | "warning";
  children: React.ReactNode;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "rounded-lg border px-4 py-3 text-sm",
        tone === "info" && "border-sky-200 bg-sky-50 text-sky-800",
        tone === "error" && "border-red-200 bg-red-50 text-red-800",
        tone === "success" && "border-green-200 bg-green-50 text-green-800",
        tone === "warning" && "border-amber-200 bg-amber-50 text-amber-900"
      )}
    >
      {children}
    </div>
  );
}

export function Stars({ rating, count }: { rating: number | null; count?: number }) {
  if (rating === null) {
    return <span className="text-xs text-stone-400">No reviews yet</span>;
  }
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <span className="text-amber-500" aria-hidden>
        {"★".repeat(Math.round(rating))}
        <span className="text-stone-300">{"★".repeat(5 - Math.round(rating))}</span>
      </span>
      <span className="text-xs text-stone-500">
        {rating.toFixed(1)}
        {count !== undefined ? ` (${count})` : ""}
      </span>
    </span>
  );
}

export function QtyStepper({
  value,
  onChange,
  max = 50,
  small = false,
}: {
  value: number;
  onChange: (v: number) => void;
  max?: number;
  small?: boolean;
}) {
  return (
    <div className={cn("inline-flex items-center rounded-lg border border-stone-300", small ? "h-8" : "h-10")}>
      <button
        type="button"
        aria-label="Decrease quantity"
        disabled={value <= 1}
        onClick={() => onChange(Math.max(1, value - 1))}
        className="flex h-full w-8 items-center justify-center text-stone-600 hover:bg-stone-100 disabled:opacity-40"
      >
        −
      </button>
      <span className={cn("px-3 text-center font-semibold text-stone-900", small ? "text-sm" : "")}>
        {value}
      </span>
      <button
        type="button"
        aria-label="Increase quantity"
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className="flex h-full w-8 items-center justify-center text-stone-600 hover:bg-stone-100 disabled:opacity-40"
      >
        +
      </button>
    </div>
  );
}

export function Badge({
  children,
  tone = "stone",
}: {
  children: React.ReactNode;
  tone?: "stone" | "red" | "amber" | "green" | "sky" | "purple";
}) {
  const tones: Record<string, string> = {
    stone: "bg-stone-100 text-stone-700",
    red: "bg-red-100 text-red-800",
    amber: "bg-amber-100 text-amber-900",
    green: "bg-green-100 text-green-800",
    sky: "bg-sky-100 text-sky-800",
    purple: "bg-purple-100 text-purple-800",
  };
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone])}>
      {children}
    </span>
  );
}

export function EmptyState({
  emoji,
  title,
  subtitle,
  action,
}: {
  emoji: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-16 text-center">
      <div className="text-5xl" aria-hidden>
        {emoji}
      </div>
      <h3 className="mt-4 text-lg font-bold text-stone-900">{title}</h3>
      {subtitle && <p className="mt-1 max-w-sm text-sm text-stone-500">{subtitle}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-stone-200", className)} />;
}

export function PriceTag({ price, comparePrice }: { price: number; comparePrice?: number | null }) {
  return (
    <span className="inline-flex items-baseline gap-2">
      <span className="font-bold text-stone-900">Rs {price.toLocaleString("en-IN")}</span>
      {comparePrice && comparePrice > price && (
        <span className="text-sm text-stone-400 line-through">Rs {comparePrice.toLocaleString("en-IN")}</span>
      )}
    </span>
  );
}