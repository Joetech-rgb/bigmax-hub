"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { addToCart } from "@/lib/cart";
import { formatGHS } from "@/lib/format";
import type { Product } from "@/lib/products";
import ProductImage from "@/components/shared/ProductImage";

export default function ProductCard({ p }: { p: Product }) {
  return (
    <div className="card-apple-lift overflow-hidden rounded-card border border-line bg-white">
      <Link href={`/shop/${p.slug}`}>
        <ProductImage src={p.image} alt={p.name} className="card-media-zoom aspect-[4/3]" />
      </Link>
      <div className="p-4">
        <div className="mb-2 flex flex-wrap gap-1.5 text-[10px] font-semibold">
          <span className="rounded-full bg-sky px-2 py-0.5 text-navy">{p.ram}</span>
          <span className="rounded-full bg-sky px-2 py-0.5 text-navy">{p.ssd}</span>
          <span className="rounded-full bg-gold/30 px-2 py-0.5 text-navy">{p.condition}</span>
        </div>
        <Link href={`/shop/${p.slug}`} className="block text-sm font-semibold">{p.name}</Link>
        <div className="mt-2 flex items-center justify-between">
          <span className="price">{formatGHS(p.price)}</span>
          <button onClick={() => addToCart({ slug: p.slug, name: p.name, price: p.price })} className="btn-apple-tactile flex h-10 w-10 items-center justify-center rounded-control bg-cobalt text-white" aria-label="Add to bag">
            <Plus size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}