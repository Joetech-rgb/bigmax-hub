"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Minus, Plus } from "lucide-react";
import { openLead } from "@/lib/lead";
import { formatGHS } from "@/lib/format";

const API = process.env.NEXT_PUBLIC_API_URL;

type W = {
  slug: string; name: string; image: string | null; condition: string; ram: string; ssd: string;
  retail: number; t3: number; t6: number; in_stock: boolean; stock: number;
};

const unit = (w: W, q: number) => (q >= 6 ? w.t6 : q >= 3 ? w.t3 : w.retail);

export default function Wholesale() {
  const [list, setList] = useState<W[] | null>(null);
  const [qty, setQty] = useState<Record<string, number>>({});

  useEffect(() => {
    fetch(`${API}/wholesale/`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then(setList)
      .catch(() => setList([]));
  }, []);

  const chosen = (list ?? []).filter((w) => (qty[w.slug] ?? 0) > 0);
  const devices = chosen.reduce((s, w) => s + qty[w.slug], 0);
  const estimate = chosen.reduce((s, w) => s + unit(w, qty[w.slug]) * qty[w.slug], 0);

  function set(w: W, n: number) {
    const v = Math.max(0, Math.min(n, w.stock, 200));
    setQty((q) => ({ ...q, [w.slug]: v }));
  }

  function quote() {
    const summary = chosen.length
      ? "Bulk quote: " + chosen.map((w) => `${w.name} x${qty[w.slug]} @ GHS ${unit(w, qty[w.slug])}`).join("; ")
      : "Bulk and wholesale pricing";
    openLead({ interest: "Wholesale", product: summary });
  }

  return (
    <main className="px-4 pt-4">
      <header className="flex items-center justify-between">
        <Link href="/" aria-label="Back" className="btn-apple-tactile flex h-10 w-10 items-center justify-center rounded-full bg-white"><ArrowLeft size={18} /></Link>
        <span className="text-sm font-semibold tracking-[0.3em] text-[#111111]">BIGMAX</span>
        <Link href="/shop" className="text-sm text-[#6B7280]">Shop</Link>
      </header>

      <span className="mt-5 inline-block rounded-full bg-[#111111] px-3 py-1 text-[10px] font-semibold tracking-wider text-white">WHOLESALE PRICING</span>
      <h1 className="mt-2 text-2xl text-[#111111]">Bulk &amp; Wholesale Tiers</h1>
      <p className="mt-1 text-sm text-[#6B7280]">Buy more, pay less per device. Final prices are confirmed on WhatsApp.</p>

      {!list && <p className="mt-10 text-center text-sm text-[#6B7280]">Loading...</p>}
      {list && list.length === 0 && <p className="mt-10 text-center text-sm text-[#6B7280]">Bulk prices are coming soon. Tap the button below and we will quote you directly.</p>}

      <section className="mt-5 space-y-3">
        {list?.map((w) => {
          const q = qty[w.slug] ?? 0;
          return (
            <div key={w.slug} className="flex gap-3 rounded-2xl bg-white p-3">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F3F4F6]">
                {w.image ? <img src={w.image} alt={w.name} className="h-full w-full object-contain p-1" /> : <span className="text-[10px] text-[#6B7280]">no photo</span>}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#111111]">{w.name}</p>
                <p className="truncate text-xs text-[#6B7280]">{[w.ram, w.ssd, w.condition].filter(Boolean).join(" \u00B7 ")}</p>
                <div className="mt-2 space-y-1 text-xs">
                  <p className={`flex justify-between rounded-lg px-2 py-1 ${q >= 3 && q < 6 ? "bg-[#111111] text-white" : "bg-[#F3F4F6] text-[#111111]"}`}><span>3-5 units</span><span className="price">{formatGHS(w.t3)}/ea</span></p>
                  <p className={`flex justify-between rounded-lg px-2 py-1 ${q >= 6 ? "bg-[#111111] text-white" : "bg-[#F3F4F6] text-[#111111]"}`}><span>6+ units</span><span className="price">{formatGHS(w.t6)}/ea</span></p>
                </div>
                {!w.in_stock ? (
                  <p className="mt-2 text-xs text-[#6B7280]">Out of stock. Ask us on WhatsApp.</p>
                ) : q === 0 ? (
                  <button onClick={() => set(w, 3)} className="btn-apple-tactile mt-2 h-10 w-full rounded-full bg-[#111111] text-sm font-semibold text-white">Add to Order</button>
                ) : (
                  <div className="mt-2 flex items-center justify-between">
                    <span className="flex items-center gap-2 rounded-full bg-[#F3F4F6] p-1">
                      <button onClick={() => set(w, q - 1)} aria-label="Less" className="flex h-8 w-8 items-center justify-center rounded-full bg-white"><Minus size={14} /></button>
                      <span className="w-6 text-center text-sm font-semibold">{q}</span>
                      <button onClick={() => set(w, q + 1)} aria-label="More" className="flex h-8 w-8 items-center justify-center rounded-full bg-white"><Plus size={14} /></button>
                    </span>
                    <span className="price text-sm">{formatGHS(unit(w, q))}/ea</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </section>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5E7EB] bg-white">
        <div className="mx-auto max-w-2xl p-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          {devices > 0 && (
            <p className="mb-2 flex justify-between px-1 text-xs text-[#6B7280]">
              <span>{devices} {devices === 1 ? "device" : "devices"} in your order</span>
              <span>Estimate <span className="price text-sm text-[#111111]">{formatGHS(estimate)}</span> (to be confirmed)</span>
            </p>
          )}
          <button onClick={quote} className="btn-apple-tactile h-12 w-full rounded-full bg-[#111111] text-sm font-semibold text-white">Request Bulk Quote on WhatsApp</button>
        </div>
      </div>
    </main>
  );
}