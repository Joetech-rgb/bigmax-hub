"use client";

import { useEffect, useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import AdminShell from "@/components/portal/AdminShell";
import StatusPill from "@/components/portal/StatusPill";
import { aget, apost } from "@/lib/admin";
import { fetchProducts } from "@/lib/catalog";
import type { Product } from "@/lib/products";
import { formatGHS } from "@/lib/format";

type Camp = {
  id: number; code: string; title: string; platform: string; status: string;
  clicks: number; leads: number; orders: number; revenue: number;
  product: { name: string; price: number; ram: string; ssd: string } | null;
};

const PLATFORMS: [string, string][] = [["tiktok", "TikTok"], ["instagram", "Instagram"], ["whatsapp", "WhatsApp Status"], ["facebook", "Facebook"], ["snapchat", "Snapchat"], ["linkedin", "LinkedIn"]];
const LABEL: Record<string, string> = Object.fromEntries(PLATFORMS);
const CHECKLIST: Record<string, string[]> = {
  tiktok: ["Copy the caption", "Post the video on TikTok", "Make sure the link in bio is the tracked link"],
  instagram: ["Copy the caption", "Post the Reel or post", "Update the link in bio to the tracked link"],
  facebook: ["Copy the caption", "Post with the tracked link"],
  snapchat: ["Copy the caption", "Post the Snap with the tracked link"],
  linkedin: ["Copy the caption", "Post with the tracked link"],
  whatsapp: ["Copy the message", "Post to your Status yourself", "Share the tracked link"],
};
const card = "rounded-xl border border-gray-200 bg-white p-4 sm:p-6";

export default function CampaignsPage() {
  const [rows, setRows] = useState<Camp[]>([]);
  const [prods, setProds] = useState<Product[]>([]);
  const [sel, setSel] = useState<Camp | null>(null);
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const [f, setF] = useState({ platform: "tiktok", code: "", title: "", product: "" });
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState("");
  const [site, setSite] = useState("");
  const qr = useRef<HTMLDivElement>(null);

  async function load(selectId?: number) {
    const r = await aget<Camp[]>("/admin/campaigns/");
    setRows(r);
    const id = selectId ?? sel?.id;
    if (id) setSel(r.find((c) => c.id === id) ?? null);
  }
  useEffect(() => {
    setSite(window.location.origin);
    load().catch((e) => setErr(e.message));
    fetchProducts().then(setProds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    try {
      const c = await apost<{ id: number }>("/admin/campaigns/", f);
      setF({ ...f, code: "", title: "" });
      await load(c.id);
    } catch (x) { setErr((x as Error).message); }
  }

  async function publish() {
    if (!sel) return;
    await apost(`/admin/campaigns/${sel.id}/publish/`);
    await load(sel.id);
  }

  function pick(c: Camp) {
    setSel(c);
    if (window.innerWidth < 1024) document.getElementById("preview")?.scrollIntoView({ behavior: "smooth" });
  }

  const base = process.env.NEXT_PUBLIC_SITE_URL || site;
  const link = sel ? `${base}/v/${sel.code}` : "";
  const caption = sel
    ? `${sel.product ? `${sel.product.name} \u2022 ${[sel.product.ram, sel.product.ssd].filter(Boolean).join(" \u2022 ")} \u2022 ` : ""}6-Month Warranty \u2022 Same-Day Delivery in Accra. Link in bio, choose Video ${sel.code}.`
    : "";

  async function copy(key: string, text: string) {
    try { await navigator.clipboard.writeText(text); } catch {}
    setCopied(key);
    setTimeout(() => setCopied(""), 1600);
  }
  function downloadQr() {
    const c = qr.current?.querySelector("canvas");
    if (!c || !sel) return;
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = `video-${sel.code}-qr.png`;
    a.click();
  }

  const input = "mt-1 h-12 w-full rounded-lg border border-gray-200 bg-white px-3 outline-none focus:border-[#111111]";

  return (
    <AdminShell>
      <h1 className="text-2xl">Campaign &amp; Post Builder</h1>
      <p className="text-sm text-slate-600">Prepare a post, copy the caption and tracked link, post manually, then mark it published.</p>
      {err && <p className="mt-3 text-sm text-red-600">{err}</p>}

      <div className="mt-5 grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <form onSubmit={create} className={card}>
          <h2 className="text-lg">New campaign</h2>
          <label className="mt-3 block text-sm font-medium">Platform
            <select value={f.platform} onChange={(e) => setF({ ...f, platform: e.target.value })} className={input}>
              {PLATFORMS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label className="mt-3 block text-sm font-medium">Featured product
            <select value={f.product} onChange={(e) => setF({ ...f, product: e.target.value })} className={input}>
              <option value="">None</option>
              {prods.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
            </select>
          </label>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium">Video code (optional)
              <input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="Auto-generated if blank" className={input} />
            </label>
            <label className="block text-sm font-medium">Title (optional)
              <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className={input} />
            </label>
          </div>
          <button className="btn-apple-tactile mt-4 h-12 w-full rounded-full bg-[#111111] font-semibold text-white">Create campaign</button>
        </form>

        <section id="preview" className={`${card} scroll-mt-20`}>
          {!sel ? <p className="text-sm text-slate-500">Select or create a campaign to see its tracked link, QR code and checklist.</p> : (
            <div className="animate-apple-modal" key={sel.id}>
              <h2 className="text-lg">Video {sel.code} - {LABEL[sel.platform] ?? sel.platform}</h2>
              <p className="mt-3 text-xs text-slate-500">Tracked link</p>
              <div className="mt-1 flex gap-2">
                <input readOnly value={link} className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm" />
                <button onClick={() => copy("link", link)} className={`btn-apple-tactile shrink-0 rounded-lg px-4 text-sm font-semibold text-white ${copied === "link" ? "bg-emerald-600" : "bg-[#111111]"}`}>{copied === "link" ? "Copied!" : "Copy"}</button>
              </div>
              <p className="mt-4 text-xs text-slate-500">Caption</p>
              <textarea readOnly value={caption} rows={3} className="mt-1 w-full rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm" />
              <button onClick={() => copy("cap", caption)} className={`btn-apple-tactile mt-2 rounded-lg px-4 py-2 text-sm font-semibold text-white ${copied === "cap" ? "bg-emerald-600" : "bg-neutral-800"}`}>{copied === "cap" ? "Copied!" : "Copy caption"}</button>
              <div className="mt-5 flex items-center gap-4">
                <div ref={qr} className="rounded-lg border border-gray-200 bg-white p-2"><QRCodeCanvas value={link} size={110} /></div>
                <button onClick={downloadQr} className="text-sm underline">Download QR</button>
              </div>
              <h3 className="mt-5 text-sm">Posting checklist</h3>
              {(CHECKLIST[sel.platform] ?? CHECKLIST.tiktok).map((t, i) => (
                <label key={t} className="mt-2 flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={!!ticks[`${sel.id}:${i}`]} onChange={(e) => setTicks({ ...ticks, [`${sel.id}:${i}`]: e.target.checked })} />
                  <span className={ticks[`${sel.id}:${i}`] ? "text-slate-400 line-through" : ""}>{t}</span>
                </label>
              ))}
              <p className="mt-2 text-xs text-slate-500">Posting stays manual. BigMax never auto-posts, so your accounts stay safe.</p>
              <button onClick={publish} disabled={sel.status === "published"} className="btn-apple-tactile mt-4 h-12 w-full rounded-full bg-emerald-600 font-semibold text-white disabled:opacity-50">{sel.status === "published" ? "Published" : "Mark as Published"}</button>
            </div>
          )}
        </section>
      </div>

      <div className="mt-6 w-full overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-gray-50 text-left text-xs text-slate-500">
            <tr><th className="px-3 py-3">Video</th><th className="px-3 py-3 text-right">Clicks</th><th className="px-3 py-3 text-right">Leads</th><th className="px-3 py-3 text-right">Orders</th><th className="px-3 py-3 text-right">Revenue</th><th className="w-8 px-3" /></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td className="px-3 py-4 text-slate-500" colSpan={6}>No campaigns yet.</td></tr>}
            {rows.map((c) => (
              <tr key={c.id} onClick={() => pick(c)} className={`cursor-pointer border-t border-gray-100 hover:bg-gray-50 ${sel?.id === c.id ? "bg-gray-50" : ""}`}>
                <td className="px-3 py-3 font-medium">{LABEL[c.platform] ?? c.platform} {c.code} <StatusPill status={c.status === "published" ? "paid" : "pending"} /></td>
                <td className="px-3 py-3 text-right">{c.clicks}</td>
                <td className="px-3 py-3 text-right">{c.leads}</td>
                <td className="px-3 py-3 text-right">{c.orders}</td>
                <td className="px-3 py-3 text-right">{formatGHS(c.revenue)}</td>
                <td className="px-3 py-3 text-gray-400">&rsaquo;</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}