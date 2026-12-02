"use client";

import { useEffect, useMemo, useState } from "react";
import AdminShell from "@/components/portal/AdminShell";
import KpiCard from "@/components/portal/KpiCard";
import PerformanceChart, { type RPt } from "@/components/charts/PerformanceChart";
import { adownload, aget } from "@/lib/admin";
import { fmtDate, ymd } from "@/lib/dates";
import { formatGHS } from "@/lib/format";

type Row = { label: string; clicks: number; leads: number; orders: number; revenue: number; commission?: number };
type Rep = { group: string; from: string; to: string; rows: Row[]; totals: { clicks: number; leads: number; orders: number; revenue: number; commission: number } };
type Tr = { points: RPt[]; clicks_since: string | null };

const groups = [["video", "By video"], ["platform", "By platform"], ["reseller", "By reseller"]] as const;
const card = "rounded-xl border border-gray-200 bg-white p-4 sm:p-5";
const conv = (r: Row) => (r.clicks > 0 ? (r.orders / r.clicks) * 100 : r.leads > 0 ? (r.orders / r.leads) * 100 : 0);

function preset(k: "today" | "7d" | "month"): [string, string] {
  const n = new Date();
  const today = ymd(n);
  if (k === "today") return [today, today];
  if (k === "7d") return [ymd(new Date(n.getTime() - 6 * 864e5)), today];
  return [ymd(new Date(n.getFullYear(), n.getMonth(), 1)), today];
}

export default function ReportsPage() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [group, setGroup] = useState<(typeof groups)[number][0]>("video");
  const [rep, setRep] = useState<Rep | null>(null);
  const [tr, setTr] = useState<Tr | null>(null);
  const [err, setErr] = useState("");
  const [on, setOn] = useState(false);

  useEffect(() => {
    const n = new Date();
    setFrom(ymd(new Date(n.getTime() - 29 * 864e5)));
    setTo(ymd(n));
  }, []);

  useEffect(() => {
    if (!from || !to) return;
    const qs = `from=${from}&to=${to}&group=${group}`;
    setOn(false);
    aget<Rep>(`/admin/reports/?${qs}`).then((r) => { setRep(r); setErr(""); requestAnimationFrame(() => setOn(true)); }).catch((e) => setErr(e.message));
    aget<Tr>(`/admin/reports/trend/?${qs}`).then(setTr).catch(() => setTr(null));
  }, [from, to, group]);

  async function exp(fmt: "csv" | "xlsx") {
    try { await adownload(`/admin/reports/export/?from=${from}&to=${to}&group=${group}&format=${fmt}`, `bigmax-${group}-${from}-to-${to}.${fmt}`); } catch (e) { setErr((e as Error).message); }
  }
  function applyPreset(k: "today" | "7d" | "month") { const [a, b] = preset(k); setFrom(a); setTo(b); }

  const rows = useMemo(() => [...(rep?.rows ?? [])].sort((a, b) => b.revenue - a.revenue || b.clicks - a.clicks), [rep]);
  const top = Math.max(1, ...rows.map((r) => r.revenue));
  const inp = "rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm";
  const pill = "btn-apple-tactile whitespace-nowrap rounded-full border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold";

  return (
    <AdminShell>
      <h1 className="text-2xl">Attribution &amp; Exports</h1>
      <p className="text-sm text-slate-600">Video to click to lead to paid order. Clicks are all-time per video; leads, orders and revenue follow the date range.</p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className={inp} />
          <span className="text-sm text-slate-500">to</span>
          <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className={inp} />
        </div>
        <div className="flex gap-2">
          <button onClick={() => exp("csv")} className="btn-apple-tactile whitespace-nowrap rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold">Export CSV</button>
          <button onClick={() => exp("xlsx")} className="btn-apple-tactile whitespace-nowrap rounded-lg bg-[#111111] px-4 py-2 text-sm font-semibold text-white">Export Excel</button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button onClick={() => applyPreset("today")} className={pill}>Today</button>
        <button onClick={() => applyPreset("7d")} className={pill}>Last 7 days</button>
        <button onClick={() => applyPreset("month")} className={pill}>This month</button>
        {from && to && <span className="text-sm font-medium text-gray-700">{fmtDate(from)} &ndash; {fmtDate(to)}</span>}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {groups.map(([k, l]) => (
          <button key={k} onClick={() => setGroup(k)} className={`btn-apple-tactile rounded-full px-4 py-1.5 text-sm font-medium ${group === k ? "bg-[#111111] text-white" : "border border-gray-200 bg-white"}`}>{l}</button>
        ))}
      </div>
      {err && <p className="mt-3 text-sm text-red-600">{err}</p>}

      {rep && (
        <>
          <div className="mt-5 grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4">
            <KpiCard label="Clicks (all-time)" value={String(rep.totals.clicks)} />
            <KpiCard label="Leads" value={String(rep.totals.leads)} />
            <KpiCard label="Paid orders" value={String(rep.totals.orders)} />
            <KpiCard label="Revenue" value={formatGHS(rep.totals.revenue)} />
          </div>

          <section className={`${card} mt-5`}>
            <h2 className="text-lg">Performance Over Time</h2>
            <p className="mb-3 text-xs text-gray-500">
              {group === "reseller" ? "Reseller-attributed activity. Reseller link visits are not counted as clicks." : "Campaign-attributed activity."}
              {tr?.clicks_since ? ` Daily clicks are counted from ${fmtDate(tr.clicks_since)}.` : " Daily clicks start counting from the first tracked visit."}
            </p>
            {tr ? <PerformanceChart data={tr.points} /> : <p className="py-16 text-center text-sm text-gray-500">Loading chart...</p>}
          </section>

          <div className="mt-5 w-full overflow-x-auto rounded-xl border border-gray-200 bg-white">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-gray-50 text-left text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-3">Name</th><th className="px-3 py-3 text-right">Clicks</th><th className="px-3 py-3 text-right">Leads</th><th className="px-3 py-3 text-right">Orders</th>
                  <th className="px-3 py-3 text-right" title="Paid orders divided by clicks (or by leads when there are no clicks)">Conv. %</th>
                  <th className="px-3 py-3 text-right">Revenue</th>{group === "reseller" && <th className="px-3 py-3 text-right">Commission</th>}<th className="w-36 px-3 py-3" />
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && <tr><td className="px-3 py-4 text-slate-500" colSpan={8}>No data for this range.</td></tr>}
                {rows.map((r) => (
                  <tr key={r.label} className="border-t border-gray-100">
                    <td className="px-3 py-3 font-medium">{r.label}</td>
                    <td className="px-3 py-3 text-right">{group === "reseller" ? "-" : r.clicks}</td>
                    <td className="px-3 py-3 text-right">{r.leads}</td>
                    <td className="px-3 py-3 text-right">{r.orders}</td>
                    <td className="px-3 py-3 text-right">{conv(r).toFixed(1)}%</td>
                    <td className="whitespace-nowrap px-3 py-3 text-right">{formatGHS(r.revenue)}</td>
                    {group === "reseller" && <td className="whitespace-nowrap px-3 py-3 text-right">{formatGHS(r.commission ?? 0)}</td>}
                    <td className="px-3 py-3"><div className="h-2 overflow-hidden rounded-full bg-gray-100"><div className="h-full w-full origin-left rounded-full bg-[#111111]" style={{ transform: `scaleX(${on ? r.revenue / top : 0})`, transition: "transform 240ms var(--ease-apple-out)" }} /></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </AdminShell>
  );
}