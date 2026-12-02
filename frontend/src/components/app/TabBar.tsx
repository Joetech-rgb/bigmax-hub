"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, Package, ShoppingCart, User, X } from "lucide-react";
import { useCart } from "@/lib/cart";

const LINKS = [
  { href: "/", label: "Home", Icon: Home },
  { href: "/shop", label: "Shop", Icon: LayoutGrid },
];

export default function TabBar() {
  const path = usePathname();
  const count = useCart().reduce((s, i) => s + i.qty, 0);
  const [sheet, setSheet] = useState(false);

  useEffect(() => {
    const open = () => setSheet(true);
    window.addEventListener("open-profile", open);
    return () => window.removeEventListener("open-profile", open);
  }, []);

  const openCart = () => window.dispatchEvent(new Event("open-cart"));
  const on = (href: string) => path === href;
  const bar = "btn-apple-tactile flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium";

  return (
    <>
      {/* phones: fixed bottom bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5E7EB] bg-white md:hidden">
        <div className="mx-auto flex max-w-2xl px-2 pb-[env(safe-area-inset-bottom)]">
          {LINKS.map(({ href, label, Icon }) => (
            <Link key={href} href={href} className={`${bar} ${on(href) ? "text-[#111111]" : "text-[#6B7280]"}`}><Icon size={20} />{label}</Link>
          ))}
          <button onClick={openCart} className={`${bar} text-[#6B7280]`}>
            <span className="relative">
              <ShoppingCart size={20} />
              {count > 0 && <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#111111] px-1 text-[10px] font-semibold text-white">{count}</span>}
            </span>
            Cart
          </button>
          <Link href="/track" className={`${bar} ${on("/track") ? "text-[#111111]" : "text-[#6B7280]"}`}><Package size={20} />Orders</Link>
          <button onClick={() => setSheet(true)} className={`${bar} text-[#6B7280]`}><User size={20} />Profile</button>
        </div>
      </nav>

      {/* desktop and tablet: fixed left sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-[#E5E7EB] bg-white p-4 md:flex">
        <Link href="/" className="px-3 py-4 text-sm font-semibold tracking-[0.4em] text-[#111111]">BIGMAX</Link>
        <nav className="mt-4 flex flex-col gap-1">
          {LINKS.map(({ href, label, Icon }) => (
            <Link key={href} href={href} className={`btn-apple-tactile flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium ${on(href) ? "bg-[#111111] text-white" : "text-[#111111] hover:bg-[#F3F4F6]"}`}><Icon size={18} />{label}</Link>
          ))}
          <button onClick={openCart} className="btn-apple-tactile flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-[#111111] hover:bg-[#F3F4F6]">
            <ShoppingCart size={18} />
            <span>Cart</span>
            {count > 0 && <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-[#111111] px-1.5 text-[11px] font-semibold text-white">{count}</span>}
          </button>
          <Link href="/track" className={`btn-apple-tactile flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium ${on("/track") ? "bg-[#111111] text-white" : "text-[#111111] hover:bg-[#F3F4F6]"}`}><Package size={18} />Orders</Link>
          <button onClick={() => setSheet(true)} className="btn-apple-tactile flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-[#111111] hover:bg-[#F3F4F6]"><User size={18} />Profile</button>
        </nav>
        <p className="mt-auto px-3 text-[11px] text-[#6B7280]">Same-Day Delivery in Accra and Kumasi</p>
      </aside>

      {sheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 md:items-center md:p-4" onClick={() => setSheet(false)}>
          <div onClick={(e) => e.stopPropagation()} className="animate-apple-modal w-full max-w-md rounded-t-3xl bg-white p-6 pb-8 md:rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg text-[#111111]">Profile</h3>
              <button onClick={() => setSheet(false)} aria-label="Close"><X size={20} /></button>
            </div>
            <p className="mt-1 text-sm text-[#6B7280]">Upgrade to better prices, or track what you ordered.</p>
            <div className="mt-4 grid gap-3">
              <Link href="/wholesale" onClick={() => setSheet(false)} className="btn-apple-tactile flex h-12 items-center justify-center rounded-full bg-[#111111] font-semibold text-white">Wholesale prices</Link>
              <Link href="/apply-reseller" onClick={() => setSheet(false)} className="btn-apple-tactile flex h-12 items-center justify-center rounded-full border border-[#E5E7EB] font-semibold text-[#111111]">Become a reseller</Link>
              <Link href="/reseller/login" onClick={() => setSheet(false)} className="btn-apple-tactile flex h-12 items-center justify-center rounded-full border border-[#E5E7EB] font-semibold text-[#111111]">Partner login</Link>
              <Link href="/track" onClick={() => setSheet(false)} className="btn-apple-tactile flex h-12 items-center justify-center rounded-full border border-[#E5E7EB] font-semibold text-[#111111]">Track an order</Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}