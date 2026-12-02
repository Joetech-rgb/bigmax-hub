"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import AdminShell from "@/components/portal/AdminShell";
import ConfirmDialog from "@/components/portal/ConfirmDialog";
import { adelete, aget, apatch, apost } from "@/lib/admin";
import { formatGHS } from "@/lib/format";

type Promo = {
  id: number; badge_text: string; headline: string; product: string; product_name: string; price: number; price_after: number;
  discount_type: string; discount_value: number; cta_url: string; starts_at: string; ends_at: string; is_active: boolean; state: string;
};
type Prod = { slug: string; name: string; price: number };
const blank = { badge_text: "20% OFF PROMO", headline: "", product: "", discount_type: "PERCENT", discount_value: "10", cta_url: "", starts_at: "", ends_at: "", is_active: true };
const STATE: Record<string, string> = {
  live: "bg-emerald-100 text-emerald-700", scheduled: "bg-amber-100 text-amber-700", ended: "bg-gray-100 text-gray-600", off: "bg-gray-100 text-gray-600",
};
const act = "btn-apple-tactile whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold";

export default function PromotionsPage() {
  const [promos, setPromos] = useState<Promo[]>([]);
  const [prods, setProds] = useState<Prod[]>([]);
  const [edit, setEdit] = useState<Promo | "new" | null>(null);
  const [del, setDel] = useState<Promo | null>(null);
  const [f, setF] = useState(blank);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    const d = await aget<{ products: Prod[]; promotions: Promo[] }>("/admin/promotions/");
    setPromos(d.promotions); setProds(d.products);
  }
  useEffect(() => { load().catch((e) => setErr(e.message)); }, []);

  // the shop banner shows the newest live promotion
  const bannerId = promos.filter((p) => p.state === "live").reduce((m, p) => Math.max(m, p.id), 0);

  function open(p: Promo | "new") {
    setErr(""); setEdit(p);
    if (p === "new") setF({ ...blank, product: prods[0]?.slug ?? "" });
    else setF({ badge_text: p.badge_text, headline: p.headline, product: p.product, discount_type: p.discount_type, discount_value: String(p.discount_value), cta_url: p.cta_url, starts_at: p.starts_at, ends_at: p.ends_at, is_active: p.is_active });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    try {
      if (edit === "new") await apost("/admin/promotions/", f);
      else if (edit) await apatch(`/admin/promotions/${edit.id}/`, f);
      setMsg("Saved. The storefront updates immediately."); setEdit(null); await load();
    } catch (x) { setErr((x as Error).message); }
  }
  async function toggle(p: Promo) {
    try { await apatch(`/admin/promotions/${p.id}/`, { ...p, is_active: !p.is_active }); await load(); } catch (x) { setErr((x as Error).message); }
  }
  async function confirmDelete() {
    if (!del) return;
    const p = del; setDel(null);
    try { await adelete(`/admin/promotions/${p.id}/`); setMsg("Promotion deleted."); await load(); } catch (x) { setErr((x as Error).message); }
  }

  const input = "mt-1 h-12 w-full rounded-lg border border-gray-200 bg-white px-3 outline-none focus:border-[#111111]";
  const set = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  return (
    <AdminShell>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl">Promotions</h1>
          <p className="text-sm text-slate-600">The newest live promotion becomes the banner on the shop. The discount applies to that product everywhere, including checkout.</p>
        </div>
        <button onClick={() => open("new")} className="btn-apple-tactile h-11 shrink-0 whitespace-nowrap rounded-full bg-[#111111] px-5 text-sm font-semibold text-white">+ New promotion</button>
      </div>
      {msg && <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{msg}</p>}
      {err && !edit && <p className="mt-3 text-sm text-red-600">{err}</p>}

      <div className="mt-4 w-full overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-gray-50 text-left text-xs text-slate-500">
            <tr><th className="px-3 py-3">Promotion</th><th className="px-3 py-3 text-right">Price</th><th className="px-3 py-3">Runs</th><th className="px-3 py-3">Status</th><th className="px-3 py-3 pr-5" /></tr>
          </thead>
          <tbody>
            {promos.length === 0 && <tr><td className="px-3 py-4 text-slate-500" colSpan={5}>No promotions yet.</td></tr>}
            {promos.map((p) => (
              <tr key={p.id} className="border-t border-gray-100">
                <td className="px-3 py-3 font-medium">{p.headline}<div className="text-xs font-normal text-slate-500">{p.badge_text} &bull; {p.id === bannerId ? "Active Shop Banner" : p.product_name}</div></td>
                <td className="px-3 py-3 text-right">{formatGHS(p.price_after)}<div className="text-xs text-slate-500 line-through">{formatGHS(p.price)}</div></td>
                <td className="px-3 py-3 text-xs">{p.starts_at ? p.starts_at.replace("T", " ") : "Now"}<br />to {p.ends_at ? p.ends_at.replace("T", " ") : "no end"}</td>
                <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STATE[p.state]}`}>{p.state}</span></td>
                <td className="px-3 py-3 pr-5"><div className="flex justify-end gap-2">
                  <button onClick={() => toggle(p)} className={`${act} border-gray-300`}>{p.is_active ? "Turn off" : "Turn on"}</button>
                  <button onClick={() => open(p)} className={`${act} border-gray-300`}>Edit</button>
                  <button onClick={() => setDel(p)} className={`${act} border-red-300 text-red-700`}>Delete</button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog open={!!del} danger confirmLabel="Delete" title="Delete this promotion?" body={del ? `"${del.headline}" will stop immediately and the shop banner and discount disappear. This is logged in the audit trail.` : ""} onCancel={() => setDel(null)} onConfirm={confirmDelete} />

      {edit && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/45" onClick={() => setEdit(null)}>
          <form onSubmit={save} onClick={(e) => e.stopPropagation()} className="animate-cart-drawer flex h-full w-full max-w-md flex-col overflow-y-auto bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg">{edit === "new" ? "New promotion" : "Edit promotion"}</h3>
              <button type="button" onClick={() => setEdit(null)} aria-label="Close"><X size={20} /></button>
            </div>
            <label className="mt-4 block text-sm font-medium">Badge text<input required value={f.badge_text} onChange={set("badge_text")} className={input} /></label>
            <label className="mt-3 block text-sm font-medium">Headline<input required value={f.headline} onChange={set("headline")} placeholder="Weekend laptop sale" className={input} /></label>
            <label className="mt-3 block text-sm font-medium">Featured product
              <select required value={f.product} onChange={set("product")} className={input}>{prods.map((p) => <option key={p.slug} value={p.slug}>{p.name} ({formatGHS(p.price)})</option>)}</select>
            </label>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="block text-sm font-medium">Discount type
                <select value={f.discount_type} onChange={set("discount_type")} className={input}><option value="PERCENT">Percent (%)</option><option value="FIXED">Fixed (GHS)</option></select>
              </label>
              <label className="block text-sm font-medium">Value<input required inputMode="decimal" value={f.discount_value} onChange={set("discount_value")} className={input} /></label>
              <label className="block text-sm font-medium">Starts (optional)<input type="datetime-local" value={f.starts_at} onChange={set("starts_at")} className={input} /></label>
              <label className="block text-sm font-medium">Ends (optional)<input type="datetime-local" value={f.ends_at} onChange={set("ends_at")} className={input} /></label>
            </div>
            <label className="mt-3 block text-sm font-medium">Button link (optional)<input value={f.cta_url} onChange={set("cta_url")} placeholder="Leave empty to open the product" className={input} /></label>
            <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={f.is_active} onChange={(e) => setF({ ...f, is_active: e.target.checked })} /> Active</label>
            {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
            <button className="btn-apple-tactile mt-5 h-12 w-full rounded-full bg-[#111111] font-semibold text-white">Save promotion</button>
          </form>
        </div>
      )}
    </AdminShell>
  );
}