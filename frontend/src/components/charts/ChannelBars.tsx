import { formatGHS } from "@/lib/format";

export type Ch = { label: string; revenue: number; orders: number; share: number };
const COLORS: Record<string, string> = { TikTok: "#111111", Instagram: "#6B7280", WhatsApp: "#16A34A", "Direct Storefront": "#F59E0B" };

export default function ChannelBars({ data }: { data: Ch[] }) {
  const total = data.reduce((s, c) => s + c.revenue, 0);
  return (
    <div className="space-y-3">
      {data.map((c) => (
        <div key={c.label}>
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="font-medium">{c.label}</span>
            <span className="text-right"><span className="price">{formatGHS(c.revenue)}</span> <span className="text-xs text-gray-500">{c.share.toFixed(1)}%</span></span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-100">
            <div className="h-full w-full origin-left rounded-full" style={{ background: COLORS[c.label] ?? "#9CA3AF", transform: `scaleX(${total ? c.share / 100 : 0})`, transition: "transform 240ms var(--ease-apple-out)" }} />
          </div>
        </div>
      ))}
      {total === 0 && <p className="text-xs text-gray-500">No paid orders in the last 30 days yet.</p>}
    </div>
  );
}