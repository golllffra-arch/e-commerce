"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useCartStore } from "@/store/cart";
import { useAuthStore } from "@/store/auth";
import { cn } from "@/components/ui";

const NAV = [
  { href: "/products", label: "Shop Designs" },
  { href: "/products?category=DASHAIN", label: "Dashain" },
  { href: "/products?category=TIHAR", label: "Tihar" },
  { href: "/design-tool", label: "Design Your Own" },
];

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const count = useCartStore((s) => s.count);
  const user = useAuthStore((s) => s.user);
  const status = useAuthStore((s) => s.status);

  const isActive = (href: string) =>
    href === "/products"
      ? pathname === "/products"
      : pathname.startsWith(href.split("?")[0]);

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-700 text-2xl" aria-hidden>
            🪁
          </span>
          <span className="text-lg font-black tracking-tight text-stone-900">
            Dashain<span className="text-red-700">Tees</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                isActive(item.href)
                  ? "bg-red-50 text-red-700"
                  : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {user?.role === "ADMIN" && (
            <Link
              href="/admin"
              className={cn(
                "hidden rounded-lg px-3 py-2 text-sm font-semibold sm:block",
                pathname.startsWith("/admin")
                  ? "bg-stone-900 text-white"
                  : "text-stone-600 hover:bg-stone-100"
              )}
            >
              Admin
            </Link>
          )}
          <Link
            href={user ? "/account" : "/account/login"}
            className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-stone-600 hover:bg-stone-100 sm:block"
          >
            {status === "loading" ? "…" : user ? user.name.split(" ")[0] : "Login"}
          </Link>
          <Link
            href="/cart"
            className="relative flex h-10 w-10 items-center justify-center rounded-lg text-stone-700 hover:bg-stone-100"
            aria-label="Cart"
          >
            🛒
            {count > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-700 px-1 text-[11px] font-bold text-white">
                {count > 99 ? "99+" : count}
              </span>
            )}
          </Link>
          <button
            className="flex h-10 w-10 items-center justify-center rounded-lg text-stone-700 hover:bg-stone-100 md:hidden"
            onClick={() => setOpen(!open)}
            aria-label="Menu"
          >
            {open ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-stone-200 bg-white px-4 py-3 md:hidden">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-100"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href={user ? "/account" : "/account/login"}
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-100"
          >
            {user ? "My Account" : "Login / Register"}
          </Link>
        </nav>
      )}
    </header>
  );
}