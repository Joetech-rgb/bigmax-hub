"use client";

import { useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { compactGHS, fmtDate, shortDate } from "@/lib/dates";
import { useIsMobile } from "@/lib/useMobile";
import { formatGHS } from "@/lib/format";

export type RPt = { date: string; clicks: number; leads: number; orders: number; revenue: number };
type Key = "clicks" | "leads" | "orders" | "revenue";

const SERIES: { key: Key; label: string; color: string }[] = [
  { key: "clicks", label: "Clicks", color: "#6B7280" },
  { key: "leads", label: "Leads", color: "#111111" },
  { key: "orders", label: "Paid Orders", color: "#16A34A" },
  { key: "revenue", label: "Revenue GHS", color: "#F59E0B" },
];

export default function PerformanceChart({ data }: { data: RPt[] }) {
  const mobile = useIsMobile();
  const [on, setOn] = useState<Record<Key, boolean>>({ clicks: true, leads: true, orders: true, revenue: true });
  const counts = on.clicks || on.leads || on.orders;

  function Tip({ active, payload }: { active?: boolean; payload?: readonly { payload: RPt }[] }) {
    if (!active || !payload?.length) return null;
    const p = payload[0].payload;
    return (
      <div className="rounded-lg bg-[#111111] px-3 py-2 text-xs text-white shadow-lg">
        <p className="font-semibold">{fmtDate(p.date)}</p>
        {SERIES.filter((s) => on[s.key]).map((s) => (
          <p key={s.key} className="mt-0.5"><span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: s.color }} />{s.label}: {s.key === "revenue" ? formatGHS(p.revenue) : p[s.key]}</p>
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        {SERIES.map((s) => (
          <button key={s.key} onClick={() => setOn({ ...on, [s.key]: !on[s.key] })} aria-pressed={on[s.key]} className={`btn-apple-tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${on[s.key] ? "border-gray-300 bg-white text-gray-900" : "border-gray-200 bg-gray-50 text-gray-400"}`}>
            <span className="h-2 w-2 rounded-full" style={{ background: on[s.key] ? s.color : "#D1D5DB" }} />{s.label}
          </button>
        ))}
      </div>
      <ResponsiveContainer width="100%" height={mobile ? 200 : 260} minWidth={0}>
        <LineChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
          <XAxis dataKey="date" tickFormatter={shortDate} interval="preserveStartEnd" minTickGap={mobile ? 40 : 24} tick={{ fontSize: 11, fill: "#6B7280" }} tickLine={false} axisLine={false} />
          {counts && <YAxis yAxisId="l" width={34} allowDecimals={false} tick={{ fontSize: 11, fill: "#6B7280" }} tickLine={false} axisLine={false} />}
          {on.revenue && <YAxis yAxisId="r" orientation="right" width={58} tickFormatter={compactGHS} tick={{ fontSize: 11, fill: "#6B7280" }} tickLine={false} axisLine={false} />}
          <Tooltip content={<Tip />} cursor={{ stroke: "#9CA3AF", strokeDasharray: "3 3" }} />
          {SERIES.filter((s) => on[s.key]).map((s) => (
            <Line key={s.key} yAxisId={s.key === "revenue" ? "r" : "l"} type="monotone" dataKey={s.key} stroke={s.color} strokeWidth={2.25} dot={false} activeDot={{ r: 4 }} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}