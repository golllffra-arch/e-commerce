import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-stone-800 bg-stone-950 text-stone-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl" aria-hidden>🪁</span>
            <span className="text-lg font-black text-white">
              Dashain<span className="text-red-500">Tees</span>
            </span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-stone-400">
            Kathmandu Valley&apos;s festival tee studio. Dashain & Tihar prints and
            fully custom designs — printed in-house, delivered in 2–3 days.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wide text-white">Shop</h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="hover:text-white" href="/products">All Designs</Link></li>
            <li><Link className="hover:text-white" href="/products?category=DASHAIN">Dashain Collection</Link></li>
            <li><Link className="hover:text-white" href="/products?category=TIHAR">Tihar Collection</Link></li>
            <li><Link className="hover:text-white" href="/design-tool">Design Your Own</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wide text-white">Account</h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="hover:text-white" href="/account/login">Login</Link></li>
            <li><Link className="hover:text-white" href="/account/register">Create Account</Link></li>
            <li><Link className="hover:text-white" href="/cart">Cart</Link></li>
            <li><Link className="hover:text-white" href="/account">My Orders</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wide text-white">Delivery</h4>
          <p className="mt-3 text-sm text-stone-400">
            We deliver to <span className="text-white">Kathmandu</span>,{" "}
            <span className="text-white">Bhaktapur</span> and{" "}
            <span className="text-white">Lalitpur</span> only.
          </p>
          <p className="mt-3 text-sm text-stone-400">
            Pay by eSewa, Khalti or Cash on Delivery.
          </p>
          <p className="mt-3 text-sm text-stone-500">
            © {new Date().getFullYear()} DashainTees. Made in Kathmandu 🇳🇵
          </p>
        </div>
      </div>
    </footer>
  );
}