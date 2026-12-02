"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import AttributionPill from "@/components/shared/AttributionPill";
import { captureAttribution } from "@/lib/attribution";
import { fetchCampaign, trackClick } from "@/lib/catalog";
import type { Product } from "@/lib/products";
import { addToCart } from "@/lib/cart";
import { openLead } from "@/lib/lead";
import { formatGHS } from "@/lib/format";
import ProductImage from "@/components/shared/ProductImage";

export default function CampaignHub() {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  const [p, setP] = useState<Product | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "missing">("loading");

  useEffect(() => {
    fetchCampaign(code).then((c) => {
      if (c?.product) { setP(c.product); setState("ok"); captureAttribution(code); trackClick(code); }
      else setState("missing");
    });
  }, [code]);

  if (state === "loading") return <main className="mx-auto max-w-md px-4 py-20 text-center text-sm text-slate-500">Loading</main>;
  if (state === "missing" || !p) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-xl">This offer link is not active</h1>
        <Link href="/shop" className="btn-apple-tactile touch-48 mt-5 inline-flex items-center rounded-control bg-cobalt px-8 font-semibold text-white">Browse laptops</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md px-4 py-6">
      <AttributionPill code={code} />
      <ProductImage src={p.image} alt={p.name} className="mt-4 aspect-[4/3] rounded-card" />
      <h1 className="mt-4 text-xl">{p.name}</h1>
      <p className="price mt-1 text-2xl">{formatGHS(p.price)}</p>
      <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
        {[p.ram, p.ssd, p.battery + " battery", "6-Month Warranty"].map((t) => (
          <span key={t} className="rounded-full bg-sky px-3 py-1 text-navy">{t}</span>
        ))}
      </div>
      <div className="mt-6 grid gap-3">
        <button onClick={() => { addToCart({ slug: p.slug, name: p.name, price: p.price }, 1, false); router.push("/checkout"); }} className="btn-apple-tactile touch-48 rounded-control bg-cobalt font-semibold text-white">Order Laptop Now</button>
        <button onClick={() => openLead({ interest: "Wholesale", product: p.name })} className="btn-apple-tactile touch-48 rounded-control border border-cobalt font-semibold text-cobalt">Wholesale Enquiry</button>
        <button onClick={() => router.push("/apply-reseller")} className="btn-apple-tactile touch-48 rounded-control border border-line font-semibold">Become a Reseller</button>
        <button onClick={() => openLead({ interest: "Retail", product: p.name })} className="btn-apple-tactile touch-48 rounded-control bg-wa font-semibold text-white">Chat on WhatsApp</button>
      </div>
      <p className="mt-3 text-center text-xs text-slate-500">MTN MoMo  Telecel Cash  AT  Card</p>
    </main>
  );
}