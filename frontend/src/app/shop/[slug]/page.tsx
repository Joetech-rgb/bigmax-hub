"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Heart, MessageCircle, ShoppingCart } from "lucide-react";
import { fetchProduct } from "@/lib/catalog";
import type { Product } from "@/lib/products";
import { addToCart, useCart } from "@/lib/cart";
import { openLead } from "@/lib/lead";
import { toggleWish, useWishlist } from "@/lib/wishlist";
import { formatGHS } from "@/lib/format";
import ProductFallback from "@/components/shared/ProductFallback";

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const [p, setP] = useState<Product | null | undefined>(undefined);
  const [storage, setStorage] = useState("");
  const [color, setColor] = useState("");
  const [idx, setIdx] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const items = useCart();
  const wish = useWishlist().includes(slug);
  const count = items.reduce((s, i) => s + i.qty, 0);

  useEffect(() => {
    fetchProduct(slug).then((x) => {
      setP(x);
      setStorage(x?.variants?.storage?.[0] ?? "");
      setColor(x?.variants?.colors?.[0]?.name ?? "");
    });
  }, [slug]);

  if (p === undefined) return <main className="px-4 py-20 text-center text-sm text-[#6B7280]">Loading...</main>;
  if (!p) return <main className="px-4 py-20 text-center"><p>Product not found.</p><Link href="/shop" className="mt-4 inline-block underline">Back to shop</Link></main>;

  const images = p.images && p.images.length ? p.images : p.image ? [p.image] : [];
  const stores = p.variants?.storage ?? [];
  const colors = p.variants?.colors ?? [];
  const inStock = p.in_stock !== false;
  const variant = [storage, color].filter(Boolean).join(" \u00B7 ");
  const specs = [["Processor", p.cpu], ["RAM", p.ram], ["Storage", p.ssd], ["Battery", p.battery], ["Display", p.display]].filter(([, v]) => v);

  function add() {
    if (!p || !inStock) return;
    addToCart({ slug: p.slug, name: p.name, price: p.price, variant: variant || undefined, image: images[0] });
  }

  return (
    <main>
      <header className="flex items-center justify-between px-4 py-3">
        <Link href="/shop" aria-label="Back" className="btn-apple-tactile flex h-10 w-10 items-center justify-center rounded-full bg-[#F3F4F6]"><ArrowLeft size={18} /></Link>
        <span className="text-sm font-semibold tracking-[0.3em] text-[#111111]">BIGMAX</span>
        <div className="flex gap-2">
          <button onClick={() => toggleWish(p.slug)} aria-label="Wishlist" className="btn-apple-tactile flex h-10 w-10 items-center justify-center rounded-full bg-[#F3F4F6]">
            <Heart size={18} className={wish ? "fill-[#111111] text-[#111111]" : "text-[#111111]"} />
          </button>
          <button onClick={() => window.dispatchEvent(new Event("open-cart"))} aria-label="Cart" className="btn-apple-tactile relative flex h-10 w-10 items-center justify-center rounded-full bg-[#F3F4F6]">
            <ShoppingCart size={18} />
            {count > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#111111] px-1 text-[10px] font-semibold text-white">{count}</span>}
          </button>
        </div>
      </header>

      <div className="px-4">
        <div ref={track} onScroll={(e) => setIdx(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-3xl bg-[#F3F4F6]">
          {images.length === 0 && <div className="flex aspect-square w-full shrink-0 items-center justify-center"><ProductFallback name={p.name} cat={p.cat} /></div>}
          {images.map((src, i) => (
            <div key={src + i} className="flex aspect-square w-full shrink-0 snap-center items-center justify-center">
              <img src={src} alt={p.name} className="h-full w-full object-contain p-4" />
            </div>
          ))}
        </div>
        {images.length > 1 && (
          <div className="mt-3 flex justify-center gap-1.5">
            {images.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all ${i === idx ? "w-4 bg-[#111111]" : "w-1.5 bg-[#E5E7EB]"}`} />)}
          </div>
        )}
      </div>

      <section className="px-4 pt-5">
        <h1 className="text-2xl text-[#111111]">{p.name}</h1>
        <div className="mt-2 flex items-center gap-2 text-xs">
          {!!p.rating_count && <span className="font-semibold"><span className="text-[#FBBF24]">{"\u2605"}</span> {Number(p.rating).toFixed(1)} <span className="font-normal text-[#6B7280]">({p.rating_count} reviews)</span></span>}
          <span className={`rounded-full px-2 py-0.5 font-semibold ${inStock ? "bg-green-100 text-green-700" : "bg-[#F3F4F6] text-[#6B7280]"}`}>{inStock ? "In Stock" : "Out of stock"}</span>
        </div>

        <p className="mt-3 flex flex-wrap items-center gap-2">
          <span className="price text-3xl text-[#111111]">{formatGHS(p.price)}</span>
          {p.original_price && <span className="text-sm text-[#6B7280] line-through">{formatGHS(p.original_price)}</span>}
          {p.promo_badge && <span className="rounded-full bg-[#111111] px-2.5 py-1 text-xs font-semibold text-white">{p.promo_badge}</span>}
        </p>

        {stores.length > 0 && (
          <div className="mt-5 flex gap-2">
            {stores.map((s) => (
              <button key={s} onClick={() => setStorage(s)} className={`btn-apple-tactile rounded-full px-4 py-2 text-sm font-medium ${storage === s ? "bg-[#111111] text-white" : "border border-[#E5E7EB] text-[#111111]"}`}>{s}</button>
            ))}
          </div>
        )}

        {colors.length > 0 && (
          <div className="mt-4">
            <div className="flex gap-3">
              {colors.map((c) => (
                <button key={c.name} onClick={() => setColor(c.name)} aria-label={c.name} title={c.name} className={`btn-apple-tactile h-8 w-8 rounded-full ring-offset-2 ${color === c.name ? "ring-2 ring-[#111111]" : "ring-1 ring-[#E5E7EB]"}`} style={{ background: c.hex }} />
              ))}
            </div>
            <p className="mt-2 text-xs text-[#6B7280]">{color}</p>
          </div>
        )}

        <p className="mt-5 text-sm text-[#6B7280]">{p.condition}. 6-Month Warranty. Same-Day Delivery in Accra and Kumasi.</p>

        {specs.length > 0 && (
          <div className="mt-5 grid grid-cols-2 gap-3">
            {specs.map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-[#F3F4F6] p-3">
                <p className="text-xs text-[#6B7280]">{k}</p>
                <p className="text-sm font-semibold text-[#111111]">{v}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-2xl gap-3 p-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <button onClick={add} disabled={!inStock} className="btn-apple-tactile h-12 flex-1 rounded-full bg-[#111111] text-sm font-semibold text-white disabled:opacity-40">
            {inStock ? `Add to Cart \u2014 ${formatGHS(p.price)}` : "Out of stock"}
          </button>
          <button onClick={() => openLead({ interest: "Retail", product: p.name })} aria-label="Ask on WhatsApp" className="btn-apple-tactile flex h-12 w-12 items-center justify-center rounded-full border border-[#E5E7EB] text-[#111111]">
            <MessageCircle size={20} />
          </button>
        </div>
      </div>
    </main>
  );
}