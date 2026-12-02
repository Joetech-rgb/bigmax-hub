"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import AdminShell from "@/components/portal/AdminShell";
import UntouchedLeadDot from "@/components/portal/UntouchedLeadDot";
import { aget, apatch, apost } from "@/lib/admin";
import { fetchProducts } from "@/lib/catalog";
import type { Product } from "@/lib/products";

type Lead = {
  id: number; ref_code: string; name: string; phone: string; wa: string; interest: string; product: string;
  stage: string; source: string | null; reseller: string | null; created_at: string; untouched: boolean;
};
const STAGES = ["new", "contacted", "qualified", "converted", "lost"];
const METHODS = [["mtn", "MTN MoMo"], ["telecel", "Telecel Cash"], ["at", "AT Money"], ["card", "Card"], ["cash", "Cash"], ["bank", "Bank transfer"]];

export default function LeadsPage() {
  const [rows, setRows] = useState<Lead[]>([]);
  const [tab, setTab] = useState("all");
  const [prods, setProds] = useState<Product[]>([]);
  const [sale, setSale] = useState<Lead | null>(null);
  const [f, setF] = useState({ product: "", qty: 1, method: "mtn", address: "" });
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    setRows(await aget<Lead[]>(`/admin/leads/${tab === "all" ? "" : `?stage=${tab}`}`));
  }
  useEffect(() => { load().catch((e) => setErr(e.message)); /* eslint-disable-next-line */ }, [tab]);
  useEffect(() => { fetchProducts().then(setProds); }, []);

  async function setStage(l: Lead, stage: string) {
    try { await apatch(`/admin/leads/${l.id}/`, { stage }); await load(); } catch (e) { setErr((e as Error).message); }
  }

  function chat(l: Lead) {
    window.open(`https://wa.me/${l.wa}?text=${encodeURIComponent(`Hi ${l.name.split(" ")[0]}, this is BigMax Hub replying to your enquiry [Ref: ${l.ref_code}].`)}`, "_blank");
    if (l.stage === "new") setStage(l, "contacted");
  }

  async function submitSale(e: React.FormEvent) {
    e.preventDefault();
    if (!sale) return;
    setErr("");
    try {
      const r = await apost<{ order_number: string }>(`/admin/leads/${sale.id}/record-sale/`, { ...f, product: f.product || prods[0]?.slug });
      setMsg(`Sale recorded as order ${r.order_number}. Revenue is attributed to ${sale.source ? `Video ${sale.source}` : "this lead"}.`);
      setSale(null);
      await load();
    } catch (x) { setErr((x as Error).message); }
  }

  const input = "touch-48 mt-1 w-full rounded-control border border-line bg-white px-3 outline-none focus:border-cobalt";

  return (
    <AdminShell>
      <h1 className="text-2xl">CRM &amp; Lead Pipeline</h1>
      {msg && <p className="mt-3 rounded-control bg-green-50 p-3 text-sm text-green-700">{msg}</p>}
      {err && <p className="mt-3 text-sm text-red-600">{err}</p>}

      <div className="mt-4 flex flex-wrap gap-2">
        {["all", ...STAGES].map((s) => (
          <button key={s} onClick={() => setTab(s)} className={`btn-apple-tactile rounded-full px-4 py-1.5 text-sm font-medium capitalize ${tab === s ? "bg-navy text-white" : "border border-line bg-white"}`}>{s}</button>
        ))}
      </div>

      <div className="mt-4 overflow-x-auto rounded-card border border-line bg-white">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="bg-canvas text-left text-xs text-slate-500">
            <tr><th className="p-3">Lead</th><th className="p-3">Phone</th><th className="p-3">Interest</th><th className="p-3">Source</th><th className="p-3">Stage</th><th className="p-3" /></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td className="p-3 text-slate-500" colSpan={6}>No leads here yet.</td></tr>}
            {rows.map((l) => (
              <tr key={l.id} className="border-t border-line">
                <td className="p-3">
                  <span className="flex items-center gap-2">{l.untouched && <UntouchedLeadDot />}<span className="font-medium">{l.name}</span></span>
                  <span className="text-xs text-slate-500">{l.ref_code}{l.product ? `  ${l.product}` : ""}</span>
                </td>
                <td className="p-3">{l.phone}</td>
                <td className="p-3">{l.interest}</td>
                <td className="p-3 text-xs">{l.source ? `Video ${l.source}` : "Direct"}{l.reseller ? `  ${l.reseller}` : ""}</td>
                <td className="p-3">
                  <select value={l.stage} onChange={(e) => setStage(l, e.target.value)} className="rounded-control border border-line bg-white px-2 py-1.5 text-sm capitalize">
                    {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
                <td className="p-3">
                  <div className="flex justify-end gap-2">
                    <button onClick={() => chat(l)} className="btn-apple-tactile rounded-control bg-wa px-3 py-1.5 text-xs font-semibold text-white">WhatsApp</button>
                    <button onClick={() => { setSale(l); setF({ product: prods[0]?.slug ?? "", qty: 1, method: "mtn", address: "" }); }} className="btn-apple-tactile rounded-control bg-cobalt px-3 py-1.5 text-xs font-semibold text-white">Record Sale</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {sale && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 md:items-center md:p-4" onClick={() => setSale(null)}>
          <form onSubmit={submitSale} onClick={(e) => e.stopPropagation()} className="animate-apple-modal w-full max-w-md rounded-t-2xl bg-white p-6 md:rounded-card">
            <div className="flex items-start justify-between">
              <div><h3 className="text-lg">Record WhatsApp Sale</h3><p className="text-xs text-slate-500">{sale.name}  {sale.ref_code}{sale.source ? `  Video ${sale.source}` : ""}</p></div>
              <button type="button" onClick={() => setSale(null)} aria-label="Close"><X size={20} /></button>
            </div>
            <label className="mt-4 block text-sm font-medium">Product
              <select value={f.product} onChange={(e) => setF({ ...f, product: e.target.value })} className={input}>
                {prods.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
              </select>
            </label>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="block text-sm font-medium">Quantity
                <input type="number" min={1} max={20} value={f.qty} onChange={(e) => setF({ ...f, qty: Number(e.target.value) })} className={input} />
              </label>
              <label className="block text-sm font-medium">Paid via
                <select value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })} className={input}>
                  {METHODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>
            </div>
            <label className="mt-3 block text-sm font-medium">Delivery address (optional)
              <input value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} className={input} />
            </label>
            <p className="mt-3 text-xs text-slate-500">The price comes from the catalogue. Recording a sale marks it paid, reduces stock, credits the video and any reseller, and is written to the audit log. Only record it once the money has arrived.</p>
            {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
            <button className="btn-apple-tactile touch-48 mt-4 w-full rounded-control bg-cobalt font-semibold text-white">Record paid sale</button>
          </form>
        </div>
      )}
    </AdminShell>
  );
}