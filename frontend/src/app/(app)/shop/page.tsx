"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, MapPin, Search, SlidersHorizontal, User } from "lucide-react";
import ProductTile from "@/components/app/ProductTile";
import PromoBanner from "@/components/app/PromoBanner";
import { fetchProductsStrict } from "@/lib/catalog";
import type { Product } from "@/lib/products";

const API = process.env.NEXT_PUBLIC_API_URL || "/api";
const LOCATIONS = ["East Legon, Accra", "Osu, Accra", "Spintex, Accra", "Madina, Accra", "Adum, Kumasi", "Ahodwo, Kumasi"];
const SORTS = [["popular", "Popular"], ["low", "Price: low to high"], ["high", "Price: high to low"]];
const CONDITIONS = ["All", "Brand New", "UK Used Grade A"];
const GRID = "grid auto-rows-fr grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4";

type Cat = { slug: string; name: string; count: number; image: string | null };

export default function ShopPage() {
  const [all, setAll] = useState<Product[] | null>(null);
  const [cats, setCats] = useState<Cat[]>([]);
  const [failed, setFailed] = useState("");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [sort, setSort] = useState("popular");
  const [cond, setCond] = useState("All");
  const [panel, setPanel] = useState(false);
  const [loc, setLoc] = useState(LOCATIONS[0]);

  const load = useCallback(() => {
    setFailed(""); setAll(null);
    fetchProductsStrict().then(setAll).catch((e) => setFailed(e.message || "Could not reach the product server"));
    fetch(`${API}/storefront/categories/`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : [])).then(setCats).catch(() => setCats([]));
  }, []);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("q")) setQ(sp.get("q")!);
    if (sp.get("cat")) setCat(sp.get("cat")!);
    try { const s = localStorage.getItem("bigmax_loc"); if (s && LOCATIONS.includes(s)) setLoc(s); } catch {}
    load();
  }, [load]);

  function pickLoc(v: string) {
    setLoc(v);
    try { localStorage.setItem("bigmax_loc", v); } catch {}
  }

  function pickCat(slug: string) {
    setCat(slug);
    requestAnimationFrame(() => document.getElementById("all-devices")?.scrollIntoView({ behavior: "smooth" }));
  }

  // only real categories that have products, no duplicates
  const shown = useMemo(() => {
    const seen = new Set<string>();
    return cats.filter((c) => {
      const k = c.name.toLowerCase();
      if (c.count < 1 || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [cats]);
  const tiles = shown.filter((c) => !!c.image);

  const list = useMemo(() => {
    let r = (all ?? []).filter((p) =>
      (cat === "all" || (p.cats ?? [p.cat]).includes(cat)) &&
      (cond === "All" || p.condition === cond) &&
      (!q || p.name.toLowerCase().includes(q.toLowerCase())));
    if (sort === "low") r = [...r].sort((a, b) => a.price - b.price);
    else if (sort === "high") r = [...r].sort((a, b) => b.price - a.price);
    else r = [...r].sort((a, b) => (b.rating_count ?? 0) - (a.rating_count ?? 0));
    return r;
  }, [all, q, cat, sort, cond]);

  const trending = useMemo(
    () => [...(all ?? [])].sort((a, b) => (b.rating_count ?? 0) - (a.rating_count ?? 0)).slice(0, 4),
    [all],
  );
  const showTrending = !q && cat === "all" && cond === "All" && trending.length > 0;
  const showTiles = !q && cat === "all" && tiles.length > 0;
  const sel = "rounded-full border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#111111] outline-none";

  return (
    <main className="px-4 pb-6 lg:px-8">
      <header className="sticky top-0 z-30 -mx-4 bg-[#F3F4F6] px-4 pb-2 pt-3 lg:-mx-8 lg:px-8">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-semibold tracking-[0.35em] text-[#111111] md:hidden">BIGMAX</span>
          <label className="relative flex items-center gap-1 text-sm font-semibold text-[#111111]">
            <MapPin size={14} />
            <select value={loc} onChange={(e) => pickLoc(e.target.value)} className="appearance-none bg-transparent pr-5 outline-none">
              {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
            </select>
            <ChevronDown size={14} className="pointer-events-none absolute right-0" />
          </label>
          <button onClick={() => window.dispatchEvent(new Event("open-profile"))} aria-label="Profile" className="btn-apple-tactile flex h-10 w-10 items-center justify-center rounded-full bg-[#111111] text-white">
            <User size={18} />
          </button>
        </div>
      </header>

      <div className="mt-2 flex gap-2">
        <label className="flex h-12 flex-1 items-center gap-2 rounded-full bg-white px-4">
          <Search size={16} className="text-[#6B7280]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search phones, laptops, chargers" className="w-full bg-transparent text-sm outline-none placeholder:text-[#6B7280]" />
        </label>
        <button onClick={() => setPanel(!panel)} aria-label="Filters" className="btn-apple-tactile flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white">
          <SlidersHorizontal size={18} />
        </button>
      </div>

      {panel && (
        <div className="animate-apple-modal mt-3 flex flex-wrap gap-2 rounded-2xl bg-white p-3">
          <select value={sort} onChange={(e) => setSort(e.target.value)} className={sel}>{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          <select value={cond} onChange={(e) => setCond(e.target.value)} className={sel}>{CONDITIONS.map((c) => <option key={c}>{c}</option>)}</select>
        </div>
      )}

      <PromoBanner />

      <div className="no-scrollbar mt-4 flex gap-2.5 overflow-x-auto">
        {[{ slug: "all", name: "All" }, ...shown].map((c) => (
          <button key={c.slug} onClick={() => setCat(c.slug)} className={`btn-apple-tactile shrink-0 rounded-full px-4 py-2 text-sm font-medium ${cat === c.slug ? "bg-[#111111] text-white" : "border border-[#E5E7EB] bg-white text-[#111111]"}`}>{c.name}</button>
        ))}
      </div>

      {showTiles && (
        <section className="mt-6">
          <h2 className="text-xl font-bold text-[#111111]">Shop by category</h2>
          <div className="no-scrollbar -mx-4 mt-3 flex gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0 xl:grid-cols-7">
            {tiles.map((c) => (
              <button key={c.slug} onClick={() => pickCat(c.slug)} className="w-[30%] min-w-[96px] shrink-0 md:w-auto">
                <div className="card-apple-lift flex aspect-square items-center justify-center rounded-xl bg-[#F3F4F6] p-3 ring-1 ring-[#E5E7EB]">
                  <img src={c.image!} alt={c.name} loading="lazy" className="card-media-zoom h-full w-full object-contain" />
                </div>
                <p className="mt-2 text-center text-xs font-semibold text-[#111111]">{c.name}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {failed && (
        <div className="mt-8 rounded-2xl bg-white p-6 text-center">
          <p className="font-semibold text-[#111111]">Could not load products</p>
          <p className="mt-1 text-sm text-[#6B7280]">{failed}. Make sure the Django server is running, then try again.</p>
          <button onClick={load} className="btn-apple-tactile mt-4 h-11 rounded-full bg-[#111111] px-6 text-sm font-semibold text-white">Try again</button>
        </div>
      )}
      {!all && !failed && <p className="mt-8 text-center text-sm text-[#6B7280]">Loading...</p>}

      {all && showTrending && (
        <section className="mt-6">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-[#111111]">Trending now</h2>
            <button onClick={() => { setSort("popular"); document.getElementById("all-devices")?.scrollIntoView({ behavior: "smooth" }); }} className="btn-apple-tactile rounded-full border border-[#111111] bg-white px-4 py-1.5 text-xs font-semibold text-[#111111]">See all &rsaquo;</button>
          </div>
          <div className={`mt-3 ${GRID}`}>
            {trending.map((p) => <ProductTile key={p.slug} p={p} />)}
          </div>
        </section>
      )}

      {all && (
        <section className="mt-8">
          <p className="text-xs text-[#6B7280]">{list.length} {list.length === 1 ? "device" : "devices"}</p>
          {list.length === 0 && <p className="mt-6 text-center text-sm text-[#6B7280]">Nothing here yet. Try another category.</p>}
          <div id="all-devices" className={`mt-3 scroll-mt-4 ${GRID}`}>
            {list.map((p) => <ProductTile key={p.slug} p={p} />)}
          </div>
        </section>
      )}
    </main>
  );
}