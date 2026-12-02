"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ResellerShell from "@/components/portal/ResellerShell";
import StatusPill from "@/components/portal/StatusPill";
import { rget } from "@/lib/reseller";
import { formatGHS } from "@/lib/format";

type Row = { order_number: string; date: string; customer: string; status: string; total: number; commission: number | null; payout: string | null };
const tabs = ["All", "Pending", "Paid"] as const;

export default function ResellerOrders() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [tab, setTab] = useState<(typeof tabs)[number]>("All");

  useEffect(() => {
    rget<Row[]>("/reseller/orders/").then(setRows).catch(() => router.replace("/reseller/login"));
  }, [router]);

  const shown = (rows ?? []).filter((r) =>
    tab === "All" ? true : tab === "Pending" ? r.status === "pending_payment" : !["pending_payment", "failed"].includes(r.status));

  return (
    <ResellerShell>
      <h1 className="text-2xl">Referred Orders &amp; Payouts</h1>
      <p className="text-sm text-slate-600">Customers are shown by first name only to protect their privacy.</p>

      <div className="mt-4 flex gap-2">
        {tabs.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`btn-apple-tactile rounded-full px-4 py-1.5 text-sm font-medium ${tab === t ? "bg-navy text-white" : "border border-line bg-white"}`}>{t}</button>
        ))}
      </div>

      <div className="mt-4 overflow-x-auto rounded-card border border-line bg-white">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-canvas text-left text-xs text-slate-500">
            <tr><th className="p-3">Order</th><th className="p-3">Date</th><th className="p-3">Customer</th><th className="p-3">Status</th><th className="p-3 text-right">Total</th><th className="p-3 text-right">Commission</th><th className="p-3">Payout</th></tr>
          </thead>
          <tbody>
            {!rows && <tr><td className="p-3 text-slate-500" colSpan={7}>Loading</td></tr>}
            {rows && shown.length === 0 && <tr><td className="p-3 text-slate-500" colSpan={7}>No orders yet. Share your link to get started.</td></tr>}
            {shown.map((r) => (
              <tr key={r.order_number} className="border-t border-line">
                <td className="p-3 font-medium">#{r.order_number}</td>
                <td className="p-3">{new Date(r.date).toLocaleDateString("en-GH")}</td>
                <td className="p-3">{r.customer}</td>
                <td className="p-3"><StatusPill status={r.status} /></td>
                <td className="p-3 text-right">{formatGHS(r.total)}</td>
                <td className="p-3 text-right">{r.commission != null ? formatGHS(r.commission) : ""}</td>
                <td className="p-3">{r.payout ? <StatusPill status={r.payout} /> : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ResellerShell>
  );
}