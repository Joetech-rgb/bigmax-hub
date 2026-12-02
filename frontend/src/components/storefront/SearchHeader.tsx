"use client";

import Link from "next/link";
import { Search, ShoppingBag, User } from "lucide-react";

export default function SearchHeader() {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-4 px-4">
        <Link href="/" className="font-heading text-lg font-bold tracking-tight text-navy">
          BIGMAX <span className="text-cobalt">HUB</span>
        </Link>
        <form action="/shop" className="mx-auto hidden h-10 w-full max-w-md items-center gap-2 rounded-full bg-[#F1F3F5] px-4 md:flex">
          <Search size={16} className="text-slate-500" />
          <input name="q" placeholder="Search laptops, phones, accessories" className="w-full bg-transparent text-sm outline-none placeholder:text-slate-500" />
        </form>
        <div className="ml-auto flex items-center gap-5 text-sm font-medium">
          <button onClick={() => window.dispatchEvent(new Event("open-cart"))} className="btn-apple-tactile flex items-center gap-1.5">
            <ShoppingBag size={18} /> Cart
          </button>
          <Link href="/track" className="flex items-center gap-1.5">
            <User size={18} /> Track Order
          </Link>
        </div>
      </div>
    </header>
  );
}