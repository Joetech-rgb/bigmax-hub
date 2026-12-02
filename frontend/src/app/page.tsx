"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import AttributionCapture from "@/components/shared/AttributionCapture";
import LeadCaptureModal from "@/components/shared/LeadCaptureModal";
import { openLead } from "@/lib/lead";

// Put your logo file at public/logo.png (or change this path). If it is missing, the text wordmark shows.
const LOGO = "/logo.png";

// Your six product photos, in the order you listed them.
// To change which photo sits where, reorder this list.
const IMAGES = [
  "/images/collage/1.webp",
  "/images/collage/2.jpeg",
  "/images/collage/3.jpeg",
  "/images/collage/4.jpeg",
  "/images/collage/5.jpeg",
  "/images/collage/6.webp",
];

// Three columns of two cards. Left and right start level, the middle starts lower,
// and every card has a different height, so nothing lines up across the top or bottom.
const COLS = [
  { lead: 0, cards: [{ i: 0, h: 260 }, { i: 1, h: 224 }] },
  { lead: 45, cards: [{ i: 2, h: 218 }, { i: 3, h: 243 }] },
  { lead: 0, cards: [{ i: 4, h: 230 }, { i: 5, h: 259 }] },
];

export default function ZeroPhase() {
  const [logoOk, setLogoOk] = useState(true);
  const pill = "btn-apple-tactile flex h-11 flex-1 items-center justify-center rounded-full border border-[#E5E7EB] bg-transparent text-sm font-medium text-[#111111]";

  return (
    <main className="flex min-h-screen justify-center overflow-x-hidden bg-[#F5F4F1]">
      <Suspense fallback={null}><AttributionCapture /></Suspense>

      <div className="flex min-h-screen w-full max-w-[440px] flex-col px-5 pb-8 pt-8">
        <div className="flex h-7 items-center justify-center">
          {logoOk ? (
            <img src={LOGO} alt="BIGMAX" onError={() => setLogoOk(false)} className="h-6 w-auto" />
          ) : (
            <span className="text-sm font-semibold tracking-[0.45em] text-[#111111]">BIGMAX</span>
          )}
        </div>

        <div className="mt-6 flex gap-2.5">
          {COLS.map((col, ci) => (
            <div key={ci} className="flex min-w-0 flex-1 flex-col gap-2.5">
              {col.lead > 0 && <div style={{ aspectRatio: `124 / ${col.lead}` }} />}
              {col.cards.map((c) => (
                <div key={c.i} style={{ aspectRatio: `124 / ${c.h}` }} className="w-full overflow-hidden rounded-[22px] bg-[#E5E7EB]">
                  <img src={IMAGES[c.i]} alt="BigMax gadget" loading="eager" className="h-full w-full object-cover object-center" />
                </div>
              ))}
            </div>
          ))}
        </div>

        <h1 className="mt-8 text-center text-[28px] font-bold leading-tight">
          <span className="block text-[#111111]">Every gadget you</span>
          <span className="block text-[#6B7280]">actually want</span>
        </h1>
        <p className="mx-auto mt-3 max-w-xs text-center text-[13px] leading-relaxed text-[#111111]">
          Brand-new iPhones, Galaxy, Pixel, MacBooks and audio, sealed, verified, delivered fast.
        </p>

        <Link href="/shop" className="btn-apple-tactile mt-6 flex h-14 w-full items-center justify-center rounded-full bg-[#111111] text-base font-semibold text-white">
          Buy now
        </Link>

        <div className="mt-3 flex gap-2">
          <Link href="/wholesale" className={pill}>Wholesale</Link>
          <Link href="/apply-reseller" className={pill}>Reseller</Link>
          <button onClick={() => openLead({ interest: "Retail" })} className={pill}>WhatsApp</button>
        </div>
      </div>

      <LeadCaptureModal />
    </main>
  );
}