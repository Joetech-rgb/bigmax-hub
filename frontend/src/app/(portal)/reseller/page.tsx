"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeCanvas } from "qrcode.react";
import ResellerShell from "@/components/portal/ResellerShell";
import KpiCard from "@/components/portal/KpiCard";
import { rget } from "@/lib/reseller";
import { formatGHS } from "@/lib/format";

type Me = { group_url?: string; name: string; code: string; rate: number; earned: number; pending: number; referrals: number };

export default function ResellerDashboard() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [copied, setCopied] = useState(false);
  const qr = useRef<HTMLDivElement>(null);

  useEffect(() => {
    rget<Me>("/reseller/me/").then(setMe).catch(() => router.replace("/reseller/login"));
  }, [router]);

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const link = me ? `${site}/?ref=${me.code}` : "";

  async function copy() {
    try { await navigator.clipboard.writeText(link); } catch {}
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function downloadQr() {
    const c = qr.current?.querySelector("canvas");
    if (!c) return;
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = `bigmax-${me?.code}-qr.png`;
    a.click();
  }

  const share = `https://wa.me/?text=${encodeURIComponent(`Quality laptops with a 6-Month Warranty and same-day Accra delivery. Order here: ${link}`)}`;

  return (
    <ResellerShell>
      {!me ? <p className="text-sm text-slate-500">Loading</p> : (
        <div className="max-w-4xl">
          <h1 className="text-2xl">Hello, {me.name.split(" ")[0]}</h1>
          <p className="text-sm text-slate-600">Commission rate: {me.rate}% of each paid order</p>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <KpiCard label="Commission Earned" value={formatGHS(me.earned)} />
            <KpiCard label="Pending Payout" value={formatGHS(me.pending)} />
            <KpiCard label="Active Referrals" value={String(me.referrals)} hint="Paid orders" />
          </div>

          {me.group_url && (
            <a href={me.group_url} target="_blank" className="btn-apple-tactile mt-6 flex items-center justify-between rounded-card bg-[#111111] p-5 text-white">
              <span><span className="block text-lg">Join the partner WhatsApp group</span><span className="block text-xs text-white/70">Offers, new stock and tips for resellers</span></span>
              <span className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#111111]">Join</span>
            </a>
          )}

          <section className="mt-6 rounded-card border border-line bg-white p-5">
            <h2 className="text-lg">Your Referral &amp; Marketing Kit</h2>
            <div className="mt-4 flex flex-col gap-5 md:flex-row md:items-center">
              <div className="flex-1">
                <p className="text-xs text-slate-500">Unique tracked link</p>
                <div className="mt-1 flex gap-2">
                  <input readOnly value={link} className="w-full rounded-control border border-line bg-canvas px-3 py-2 text-sm" />
                  <button onClick={copy} className={`btn-apple-tactile touch-48 shrink-0 rounded-control px-4 text-sm font-semibold text-white ${copied ? "bg-wa" : "bg-cobalt"}`}>
                    {copied ? "Copied!" : "Copy Link"}
                  </button>
                </div>
                <a href={share} target="_blank" className="btn-apple-tactile touch-48 mt-4 flex items-center justify-center rounded-control bg-wa font-semibold text-white">
                  Share Offer on WhatsApp Status
                </a>
                <p className="mt-2 text-xs text-slate-500">Opens WhatsApp so you post it yourself. Nothing is sent automatically.</p>
              </div>
              <div className="text-center">
                <div ref={qr} className="inline-block rounded-card border border-line bg-white p-3">
                  <QRCodeCanvas value={link} size={150} />
                </div>
                <button onClick={downloadQr} className="mt-2 block w-full text-xs text-cobalt underline">Download QR</button>
              </div>
            </div>
          </section>
        </div>
      )}
    </ResellerShell>
  );
}