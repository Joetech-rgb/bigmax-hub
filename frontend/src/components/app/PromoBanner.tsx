"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { addToCart } from "@/lib/cart";
import { formatGHS } from "@/lib/format";
import type { Product } from "@/lib/products";
import ProductFallback from "@/components/shared/ProductFallback";

const API = process.env.NEXT_PUBLIC_API_URL || "/api";
type Promo = { badge: string; headline: string; cta_url: string; product: Product };

export default function PromoBanner() {
  const [promo, setPromo] = useState<Promo | null>(null);

  useEffect(() => {
    fetch(`${API}/storefront/promo/`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { promo: null }))
      .then((d) => setPromo(d.promo ?? null))
      .catch(() => setPromo(null));
  }, []);

  if (!promo) return null;
  const p = promo.product;
  const storage = p.variants?.storage?.[0];
  const color = p.variants?.colors?.[0]?.name;
  const subtitle = [storage ?? p.ssd, color, p.condition].filter(Boolean).join(" \u2022 ");

  // Shop now = quick checkout: adds the default options and opens the checkout sheet
  function quick() {
    const variant = [storage, color].filter(Boolean).join(" \u00B7 ");
    addToCart({ slug: p.slug, name: p.name, price: p.price, variant: variant || undefined, image: p.image || undefined });
  }

  return (
    <section className="mt-4 overflow-hidden rounded-3xl bg-[#111111] text-white">
      <div className="flex flex-col min-[380px]:flex-row md:min-h-[300px]">
        <div className="flex flex-1 flex-col justify-center p-5 md:p-8">
          <span className="w-fit rounded-full bg-white/15 px-3 py-1 text-[10px] font-semibold tracking-wider">{promo.badge}</span>
          <Link href={`/shop/${p.slug}`} className="mt-3 text-2xl font-bold leading-tight text-white md:text-3xl">{promo.headline}</Link>
          <p className="mt-1 text-xs text-white/70 md:text-sm">{subtitle}</p>
          <p className="mt-3 flex flex-wrap items-baseline gap-2">
            <span className="price text-lg md:text-xl">{formatGHS(p.price)}</span>
            {p.original_price && <span className="text-xs text-white/50 line-through md:text-sm">{formatGHS(p.original_price)}</span>}
          </p>
          <button onClick={quick} className="btn-apple-tactile mt-4 inline-flex h-11 w-fit items-center rounded-full bg-white px-6 text-sm font-semibold text-[#111111]">Shop now</button>
        </div>
        <div className="relative min-h-[170px] min-[380px]:w-2/5 md:w-1/2">
          {p.image ? <img src={p.image} alt={p.name} className="absolute inset-0 h-full w-full object-contain p-3 md:p-4" /> : <div className="absolute inset-0 text-white/60"><ProductFallback name={p.name} cat={p.cat} /></div>}
        </div>
      </div>
    </section>
  );
}