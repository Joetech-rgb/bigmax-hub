"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, ShoppingCart } from "lucide-react";
import AdminShell from "@/components/portal/AdminShell";
import KpiCard from "@/components/portal/KpiCard";
import UntouchedLeadDot from "@/components/portal/UntouchedLeadDot";
import TrendChart, { type Pt } from "@/components/charts/TrendChart";
import ChannelBars, { type Ch } from "@/components/charts/ChannelBars";
import { aget, staffRole } from "@/lib/admin";
import { formatGHS } from "@/lib/format";

type Ov = {
  today: number; d7: number; d30: number; open_leads: number;
  videos: { code: string; title: string; revenue: number; orders: number }[];
  untouched: { id: number; ref_code: string; name: string; source: string | null; created_at: string }[];
  low_stock: { name: string; stock: number }[];
};

const card = "rounded-xl border border-gray-200 bg-white p-4 sm:p-5";

export default function Overview() {
  const [d, setD] = useState<Ov | null>(null);
  const [days, setDays] = useState<7 | 30>(7);
  const [trend, setTrend] = useState<Pt[] | null>(null);
  const [ch, setCh] = useState<Ch[] | null>(null);
  const [err, setErr] = useState("");
  const [on, setOn] = useState(false);
  const canInventory = staffRole() === "owner";

  useEffect(() => {
    aget<Ov>("/admin/overview/").then((x) => { setD(x); requestAnimationFrame(() => setOn(true)); }).catch((e) => setErr(e.message));
    aget<{ channels: Ch[] }>("/admin/channels/?days=30").then((x) => setCh(x.channels)).catch(() => setCh([]));
  }, []);
  useEffect(() => {
    aget<{ points: Pt[] }>(`/admin/trend/?days=${days}`).then((x) => setTrend(x.points)).catch((e) => setErr(e.message));
  }, [days]);

  const top = Math.max(1, ...(d?.videos.map((v) => v.revenue) ?? [1]));

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl">Executive Overview</h1>
        <div className="flex gap-2">
          <Link href="/admin/campaigns" className="btn-apple-tactile inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#111111] px-4 text-sm font-semibold text-white"><Plus size={15} /> New Campaign</Link>
          <Link href="/admin/orders" className="btn-apple-tactile inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full border border-gray-300 bg-white px-4 text-sm font-semibold"><ShoppingCart size={15} /> View Orders</Link>
        </div>
      </div>
      {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
      {!d && !err && <p className="mt-3 text-sm text-slate-500">Loading...</p>}

      {d && (
        <>
          <div className="mt-5 grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4">
            <KpiCard label="Revenue today" value={formatGHS(d.today)} />
            <KpiCard label="Last 7 days" value={formatGHS(d.d7)} />
            <KpiCard label="Last 30 days" value={formatGHS(d.d30)} />
            <KpiCard label="Open leads" value={String(d.open_leads)} />
          </div>

          <section className={`${card} mt-6`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg">Revenue &amp; Order Trend</h2>
              <div className="flex rounded-full bg-gray-100 p-1">
                {([7, 30] as const).map((n) => (
                  <button key={n} onClick={() => setDays(n)} className={`rounded-full px-4 py-1 text-xs font-semibold ${days === n ? "bg-[#111111] text-white" : "text-gray-600"}`}>{n}D</button>
                ))}
              </div>
            </div>
            <div className="mt-4">{trend ? <TrendChart data={trend} days={days} /> : <p className="py-16 text-center text-sm text-gray-500">Loading chart...</p>}</div>
          </section>

          <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
            <section className={card}>
              <h2 className="text-lg">Top converting videos (30 days)</h2>
              {d.videos.length === 0 && <p className="mt-3 text-sm text-slate-500">No paid video-attributed orders yet.</p>}
              {d.videos.map((v) => (
                <div key={v.code} className="mt-4">
                  <div className="flex justify-between text-sm"><span>Video {v.code}</span><span className="price">{formatGHS(v.revenue)}</span></div>
                  <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-gray-100">
                    <div className="h-full w-full origin-left rounded-full bg-[#111111]" style={{ transform: `scaleX(${on ? v.revenue / top : 0})`, transition: "transform 240ms var(--ease-apple-out)" }} />
                  </div>
                </div>
              ))}
              <h3 className="mt-6 text-sm font-semibold">Revenue by channel (30 days)</h3>
              <div className="mt-3">{ch ? <ChannelBars data={ch} /> : <p className="text-xs text-gray-500">Loading...</p>}</div>
            </section>

            <div className="space-y-6">
              <section className={card}>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg">Untouched WhatsApp leads</h2>
                  <Link href="/admin/leads" className="text-xs underline">Open pipeline</Link>
                </div>
                {d.untouched.length === 0 && <p className="mt-3 text-sm text-slate-500">All caught up.</p>}
                {d.untouched.map((l) => (
                  <div key={l.id} className="mt-3 flex items-center gap-3 text-sm">
                    <UntouchedLeadDot />
                    <span className="font-medium">{l.name}</span>
                    <span className="text-slate-500">{l.ref_code}{l.source ? ` - Video ${l.source}` : ""}</span>
                  </div>
                ))}
              </section>
              <section className={card}>
                <h2 className="text-lg">Low-stock alerts</h2>
                {d.low_stock.length === 0 && <p className="mt-3 text-sm text-slate-500">Stock levels look healthy.</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  {d.low_stock.map((p) => {
                    const cls = "inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800";
                    return canInventory
                      ? <Link key={p.name} href="/admin/products" className={`${cls} hover:bg-amber-200`}>{p.name} - {p.stock} left</Link>
                      : <span key={p.name} className={cls}>{p.name} - {p.stock} left</span>;
                  })}
                </div>
              </section>
            </div>
          </div>
        </>
      )}
    </AdminShell>
  );
}