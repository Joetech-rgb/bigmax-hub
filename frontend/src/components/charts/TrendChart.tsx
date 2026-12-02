"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { compactGHS, fmtDate, shortDate, weekday } from "@/lib/dates";
import { useIsMobile } from "@/lib/useMobile";
import { formatGHS } from "@/lib/format";

export type Pt = { date: string; revenue: number; orders: number };

function Tip({ active, payload }: { active?: boolean; payload?: readonly { payload: Pt }[] }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-lg bg-[#111111] px-3 py-2 text-xs text-white shadow-lg">
      <p className="font-semibold">{fmtDate(p.date)}</p>
      <p className="mt-1">{formatGHS(p.revenue)}</p>
      <p className="text-white/70">{p.orders} paid {p.orders === 1 ? "order" : "orders"}</p>
    </div>
  );
}

export default function TrendChart({ data, days }: { data: Pt[]; days: 7 | 30 }) {
  const mobile = useIsMobile();
  const empty = data.every((d) => d.revenue === 0);
  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={mobile ? 200 : 260} minWidth={0}>
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
          <XAxis dataKey="date" tickFormatter={days === 7 ? weekday : shortDate} interval={mobile ? "preserveStartEnd" : days === 30 ? 4 : 0} tick={{ fontSize: 11, fill: "#6B7280" }} tickLine={false} axisLine={false} />
          <YAxis width={58} tickFormatter={compactGHS} domain={empty ? [0, 1000] : [0, "auto"]} tick={{ fontSize: 11, fill: "#6B7280" }} tickLine={false} axisLine={false} />
          <Tooltip content={<Tip />} cursor={{ stroke: "#9CA3AF", strokeDasharray: "3 3" }} />
          <Area type="monotone" dataKey="revenue" stroke="#F59E0B" strokeWidth={2.5} fill="url(#revFill)" />
        </AreaChart>
      </ResponsiveContainer>
      {empty && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6">
          <span className="rounded-full bg-white/90 px-4 py-1.5 text-center text-xs text-gray-600 shadow-sm ring-1 ring-gray-200">{"No paid orders in this period yet \u2014 chart updates automatically on checkout"}</span>
        </div>
      )}
    </div>
  );
}