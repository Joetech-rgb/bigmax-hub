"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { formatGHS } from "@/lib/format";
import { toggleWish, useWishlist } from "@/lib/wishlist";
import type { Product } from "@/lib/products";
import ProductFallback from "@/components/shared/ProductFallback";

export default function ProductTile({ p }: { p: Product }) {
  const wish = useWishlist().includes(p.slug);
  const sub = [p.ram, p.ssd].filter(Boolean).join(" \u2022 ");

  return (
    <div className="card-apple-lift relative flex h-full flex-col overflow-hidden rounded-2xl bg-white">
      <button
        onClick={() => toggleWish(p.slug)}
        aria-label={wish ? "Remove from wishlist" : "Add to wishlist"}
        className="btn-apple-tactile absolute right-2.5 top-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm"
      >
        <Heart size={16} className={wish ? "fill-[#111111] text-[#111111]" : "text-[#6B7280]"} />
      </button>
      {p.promo_badge && <span className="absolute left-2.5 top-2.5 z-10 rounded-full bg-[#111111] px-2 py-0.5 text-[10px] font-semibold text-white">{p.promo_badge}</span>}

      <Link href={`/shop/${p.slug}`} className="flex flex-1 flex-col p-3 sm:p-4">
        <div className="flex aspect-square w-full items-center justify-center rounded-xl bg-[#F3F4F6] p-4">
          {p.image ? (
            <img src={p.image} alt={p.name} loading="lazy" className="card-media-zoom h-full w-full object-contain" />
          ) : (
            <ProductFallback name={p.name} cat={p.cat} />
          )}
        </div>
        <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-5 text-[#111111] sm:min-h-[2.75rem]">{p.name}</p>
        <p className="mt-0.5 truncate text-xs text-[#6B7280]">{sub || p.condition}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <span>
            <span className="price text-sm text-[#111111]">{formatGHS(p.price)}</span>
            <span className="block h-4 text-[11px] text-[#6B7280] line-through">{p.original_price ? formatGHS(p.original_price) : ""}</span>
          </span>
          {!!p.rating_count && (
            <span className="shrink-0 pb-4 text-xs font-semibold text-[#111111]">
              <span className="text-[#FBBF24]">{"\u2605"}</span> {Number(p.rating).toFixed(1)}
            </span>
          )}
        </div>
      </Link>
    </div>
  );
}