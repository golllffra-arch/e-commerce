"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui";

export function AdminNav({
  items,
}: {
  items: { href: string; label: string; exact?: boolean }[];
}) {
  const pathname = usePathname();
  return (
    <nav className="mt-4 flex items-center gap-2 overflow-x-auto border-b border-stone-200 pb-3">
      {items.map((n) => {
        const active = n.exact ? pathname === n.href : pathname.startsWith(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            className={cn(
              "shrink-0 rounded-lg px-3.5 py-2 text-sm font-bold",
              active
                ? "bg-stone-900 text-white"
                : "text-stone-500 hover:bg-stone-100 hover:text-stone-900"
            )}
          >
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}