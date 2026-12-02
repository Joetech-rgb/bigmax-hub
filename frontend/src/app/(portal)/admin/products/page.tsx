"use client";

import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import AdminShell from "@/components/portal/AdminShell";
import StatusPill from "@/components/portal/StatusPill";
import { adelete, aget, apatch, apost, aupload } from "@/lib/admin";
import { formatGHS } from "@/lib/format";

type P = {
  id: number; slug: string; name: string; category: string; condition: string; cpu: string; ram: string; ssd: string;
  battery: string; display: string; retail: number; reseller: number; stock: number; threshold: number; active: boolean; low: boolean;
  image: string | null; storage: string; colors: string; t3: string; t6: string; gallery: { id: number; url: string }[];
};
type Cat = { slug: string; name: string };
const blank = { name: "", category: "", condition: "uk_used", cpu: "", ram: "", ssd: "", battery: "", display: "", retail: "", reseller: "", stock: "0", threshold: "3", active: true, storage: "", colors: "", t3: "", t6: "" };
const origin = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/api\/?$/, "");

export default function ProductsPage() {
  const [rows, setRows] = useState<P[]>([]);
  const [cats, setCats] = useState<Cat[]>([]);
  const [edit, setEdit] = useState<P | "new" | null>(null);
  const [f, setF] = useState(blank);
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  const existing = edit && edit !== "new" && edit.image ? origin + edit.image : null;
  const shown = preview ?? existing;

  async function load() {
    const d = await aget<{ categories: Cat[]; products: P[] }>("/admin/products/");
    setRows(d.products); setCats(d.categories);
  }
  useEffect(() => { load().catch((e) => setErr(e.message)); }, []);

  function open(p: P | "new") {
    setErr(""); setFile(null); setEdit(p);
    if (p === "new") setF({ ...blank, category: cats[0]?.slug ?? "" });
    else setF({ name: p.name, category: p.category, condition: p.condition === "Brand New" || p.condition === "new" ? "new" : "uk_used", cpu: p.cpu, ram: p.ram, ssd: p.ssd, battery: p.battery, display: p.display, retail: String(p.retail), reseller: String(p.reseller), stock: String(p.stock), threshold: String(p.threshold), active: p.active, storage: p.storage, colors: p.colors, t3: p.t3, t6: p.t6 });
  }

  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const x = e.target.files?.[0];
    if (!x) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(x.type)) { setErr("Use a JPG, PNG or WEBP image."); return; }
    if (x.size > 5 * 1024 * 1024) { setErr("Image is too large (max 5 MB)."); return; }
    setErr(""); setFile(x);
  }

  async function removePhoto() {
    if (!edit || edit === "new") return;
    if (file) { setFile(null); return; }
    try { await adelete(`/admin/products/${edit.id}/image/`); setEdit({ ...edit, image: null }); await load(); } catch (e) { setErr((e as Error).message); }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setBusy(true);
    const body = { name: f.name, category: f.category, condition: f.condition, cpu: f.cpu, ram: f.ram, ssd: f.ssd, battery: f.battery, display: f.display, retail_price: f.retail, reseller_price: f.reseller, stock: f.stock, threshold: f.threshold, active: f.active, storage: f.storage, colors: f.colors, tier3: f.t3, tier6: f.t6 };
    try {
      let id = edit && edit !== "new" ? edit.id : 0;
      if (edit === "new") id = (await apost<{ id: number }>("/admin/products/", body)).id;
      else if (edit) await apatch(`/admin/products/${edit.id}/`, body);
      if (file && id) await aupload(`/admin/products/${id}/image/`, "image", file);
      setMsg("Saved. The change is in the audit log."); setEdit(null); setFile(null); await load();
    } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  }

  const input = "touch-48 mt-1 w-full rounded-control border border-line bg-white px-3 outline-none focus:border-cobalt";
  const set = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  return (
    <AdminShell>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl">Products &amp; Inventory</h1>
          <p className="text-sm text-slate-600">Photos, specs, retail and reseller prices, and stock alerts.</p>
        </div>
        <button onClick={() => open("new")} className="btn-apple-tactile touch-48 rounded-control bg-cobalt px-5 font-semibold text-white">Add product</button>
      </div>
      {msg && <p className="mt-3 rounded-control bg-green-50 p-3 text-sm text-green-700">{msg}</p>}
      {err && !edit && <p className="mt-3 text-sm text-red-600">{err}</p>}

      <div className="mt-4 overflow-x-auto rounded-card border border-line bg-white">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-canvas text-left text-xs text-slate-500">
            <tr><th className="p-3">Product</th><th className="p-3 text-right">Retail</th><th className="p-3 text-right">Reseller</th><th className="p-3 text-right">Stock</th><th className="p-3">Status</th><th className="p-3" /></tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-t border-line">
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-control bg-studio">
                      {p.image ? <img src={origin + p.image} alt="" className="h-full w-full object-cover" /> : <span className="text-[9px] text-slate-400">no photo</span>}
                    </div>
                    <div><span className="font-medium">{p.name}</span><div className="text-xs text-slate-500">{p.ram} - {p.ssd}</div></div>
                  </div>
                </td>
                <td className="p-3 text-right">{formatGHS(p.retail)}</td>
                <td className="p-3 text-right">{formatGHS(p.reseller)}</td>
                <td className="p-3 text-right">{p.stock} <span className="text-xs text-slate-500">/ alert at {p.threshold}</span></td>
                <td className="p-3">{!p.active ? <StatusPill status="Hidden" /> : p.stock <= 0 ? <StatusPill status="Out of stock" /> : p.low ? <StatusPill status="Low stock" /> : <StatusPill status="In stock" />}</td>
                <td className="p-3 text-right"><button onClick={() => open(p)} className="btn-apple-tactile rounded-control border border-line px-3 py-1.5 text-xs font-semibold">Edit</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {edit && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/45" onClick={() => setEdit(null)}>
          <form onSubmit={save} onClick={(e) => e.stopPropagation()} className="animate-cart-drawer flex h-full w-full max-w-md flex-col overflow-y-auto bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg">{edit === "new" ? "Add product" : "Edit product"}</h3>
              <button type="button" onClick={() => setEdit(null)} aria-label="Close"><X size={20} /></button>
            </div>

            <div className="mt-4">
              <p className="text-sm font-medium">Product photo</p>
              <div className="mt-2 flex items-center gap-4">
                <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-card bg-studio">
                  {shown ? <img src={shown} alt="Preview" className="h-full w-full object-contain" /> : <span className="text-xs text-slate-500">no photo</span>}
                </div>
                <div className="text-xs text-slate-600">
                  <label className="btn-apple-tactile inline-block cursor-pointer rounded-control border border-line px-3 py-2 text-sm font-semibold text-ink">
                    {shown ? "Change photo" : "Choose photo"}
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} className="hidden" />
                  </label>
                  {shown && <button type="button" onClick={removePhoto} className="ml-2 text-red-600 underline">{file ? "Undo" : "Remove"}</button>}
                  <p className="mt-2">JPG, PNG or WEBP, up to 5 MB. A clean studio-style shot on a plain background looks best.</p>
                </div>
              </div>
            </div>

            <label className="mt-4 block text-sm font-medium">Name<input required value={f.name} onChange={set("name")} className={input} /></label>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="block text-sm font-medium">Category
                <select required value={f.category} onChange={set("category")} className={input}>{cats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
              </label>
              <label className="block text-sm font-medium">Condition
                <select value={f.condition} onChange={set("condition")} className={input}><option value="new">Brand New</option><option value="uk_used">UK Used Grade A</option></select>
              </label>
              <label className="block text-sm font-medium">Processor<input value={f.cpu} onChange={set("cpu")} className={input} /></label>
              <label className="block text-sm font-medium">RAM<input value={f.ram} onChange={set("ram")} className={input} /></label>
              <label className="block text-sm font-medium">Storage<input value={f.ssd} onChange={set("ssd")} className={input} /></label>
              <label className="block text-sm font-medium">Battery<input value={f.battery} onChange={set("battery")} className={input} /></label>
            </div>
            <label className="mt-3 block text-sm font-medium">Display<input value={f.display} onChange={set("display")} className={input} /></label>
            <label className="mt-3 block text-sm font-medium">Storage options (comma separated)<input value={f.storage} onChange={set("storage")} placeholder="128GB, 256GB, 512GB" className={input} /></label>
            <label className="mt-3 block text-sm font-medium">Colours (name then hex, comma separated)<input value={f.colors} onChange={set("colors")} placeholder="Natural #C9C3B8, Black #111111" className={input} /></label>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="block text-sm font-medium">3-5 units price (GHS)<input inputMode="decimal" value={f.t3} onChange={set("t3")} placeholder="optional" className={input} /></label>
              <label className="block text-sm font-medium">6+ units price (GHS)<input inputMode="decimal" value={f.t6} onChange={set("t6")} placeholder="optional" className={input} /></label>
            </div>
            <p className="mt-1 text-xs text-slate-500">Set both to list this device on the wholesale page. Leave both empty to hide it there.</p>
            {edit !== "new" && (
              <div className="mt-4">
                <p className="text-sm font-medium">More photos (up to 8)</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {edit.gallery.map((g) => (
                    <div key={g.id} className="relative h-16 w-16 overflow-hidden rounded-control bg-studio">
                      <img src={origin + g.url} alt="" className="h-full w-full object-cover" />
                      <button type="button" aria-label="Remove photo" onClick={async () => { try { await adelete(`/admin/products/${edit.id}/gallery/${g.id}/`); const d = await aget<{ products: P[] }>("/admin/products/"); setRows(d.products); setEdit(d.products.find((r) => r.id === edit.id) ?? edit); } catch (er) { setErr((er as Error).message); } }} className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center bg-black/70 text-xs text-white">x</button>
                    </div>
                  ))}
                  <label className="btn-apple-tactile flex h-16 w-16 cursor-pointer items-center justify-center rounded-control border border-dashed border-line text-xl text-slate-500">
                    +
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={async (e) => { const x = e.target.files?.[0]; if (!x || edit === "new") return; try { await aupload(`/admin/products/${edit.id}/gallery/`, "image", x); const d = await aget<{ products: P[] }>("/admin/products/"); setRows(d.products); setEdit(d.products.find((r) => r.id === edit.id) ?? edit); } catch (er) { setErr((er as Error).message); } e.target.value = ""; }} />
                  </label>
                </div>
              </div>
            )}
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="block text-sm font-medium">Retail price (GHS)<input required inputMode="decimal" value={f.retail} onChange={set("retail")} className={input} /></label>
              <label className="block text-sm font-medium">Reseller price (GHS)<input required inputMode="decimal" value={f.reseller} onChange={set("reseller")} className={input} /></label>
              <label className="block text-sm font-medium">Stock<input required inputMode="numeric" value={f.stock} onChange={set("stock")} className={input} /></label>
              <label className="block text-sm font-medium">Low-stock alert at<input required inputMode="numeric" value={f.threshold} onChange={set("threshold")} className={input} /></label>
            </div>
            <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Visible on the storefront</label>
            {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
            <button disabled={busy} className="btn-apple-tactile touch-48 mt-5 w-full rounded-control bg-cobalt font-semibold text-white disabled:opacity-60">{busy ? "Saving..." : "Save"}</button>
          </form>
        </div>
      )}
    </AdminShell>
  );
}