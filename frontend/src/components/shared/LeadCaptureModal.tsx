"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { getAttribution } from "@/lib/attribution";
import type { LeadDetail } from "@/lib/lead";

export default function LeadCaptureModal() {
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState<string | null>(null);
  const [product, setProduct] = useState<string | undefined>();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [interest, setInterest] = useState("Retail");
  const [consent, setConsent] = useState(false);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const d = ((e as CustomEvent).detail || {}) as LeadDetail;
      if (d.interest) setInterest(d.interest);
      setProduct(d.product);
      setSource(getAttribution().v);
      setOpen(true);
    };
    window.addEventListener("open-lead", onOpen);
    return () => window.removeEventListener("open-lead", onOpen);
  }, []);

  if (!open) return null;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    // TEMPORARY local ref. Phase 2 creates the real lead in Django and returns LD-XXXX.
    const ref = `LD-${Math.floor(1000 + Math.random() * 9000)}`;
    const about = product ? product : source ? `Video ${source}` : "your laptops";
    const msg = `Hi BigMax Hub, I'm ${name} [Ref: ${ref}] asking about ${about} (${interest}).`;
    window.open(`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank");
    setOpen(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 md:items-center md:p-4" onClick={() => setOpen(false)}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="animate-apple-modal w-full max-w-md rounded-t-2xl bg-white p-6 md:rounded-card">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg">Chat with BigMax Hub</h3>
            {source && <p className="mt-1 text-xs text-slate-500">Source: TikTok  Video {source}</p>}
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close"><X size={20} /></button>
        </div>

        <label className="mt-4 block text-sm font-medium">Full Name
          <input required value={name} onChange={(e) => setName(e.target.value)} className="touch-48 mt-1 w-full rounded-control border border-line px-3 outline-none focus:border-cobalt" />
        </label>
        <label className="mt-3 block text-sm font-medium">WhatsApp Number
          <input required type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="024 000 0000" className="touch-48 mt-1 w-full rounded-control border border-line px-3 outline-none focus:border-cobalt" />
        </label>
        <label className="mt-3 block text-sm font-medium">Interest
          <select value={interest} onChange={(e) => setInterest(e.target.value)} className="touch-48 mt-1 w-full rounded-control border border-line bg-white px-3 outline-none focus:border-cobalt">
            <option>Retail</option><option>Wholesale</option><option>Reseller</option>
          </select>
        </label>
        <label className="mt-4 flex items-start gap-2 text-xs text-slate-600">
          <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
          <span>I consent to BigMax Hub using my details under the Ghana Data Protection Act, 2012 (Act 843). <a href="/privacy" className="text-cobalt underline">Privacy notice</a></span>
        </label>

        <button type="submit" className="btn-apple-tactile touch-48 mt-5 w-full rounded-control bg-wa font-semibold text-white">Continue to WhatsApp</button>
      </form>
    </div>
  );
}