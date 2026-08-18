import { AdminNav } from "@/components/admin/AdminNav";

const NAV = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/products", label: "Products" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-stone-900">🛠️ Admin Panel</h1>
          <p className="text-sm text-stone-500">Festival season command centre</p>
        </div>
      </div>
      <AdminNav items={NAV} />
      <div className="mt-6">{children}</div>
    </div>
  );
}