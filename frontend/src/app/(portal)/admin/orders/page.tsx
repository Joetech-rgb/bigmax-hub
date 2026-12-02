"use client";

import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import AdminShell from "@/components/portal/AdminShell";
import ConfirmDialog from "@/components/portal/ConfirmDialog";
import StatusPill from "@/components/portal/StatusPill";
import { aget, apatch, apost, staffRole, waNumber } from "@/lib/admin";
import { formatGHS } from "@/lib/format";

type Row = {
  id: number; order_number: string; channel: string; customer: string; phone: string; items: string; total: number;
  method: string; payment_status: string; fulfilment_status: string; source: string | null; reseller: string | null; created_at: string;
};
type Confirm = { title: string; body: string; label: string; danger: boolean; run: () => Promise<void> };

const FUL: [string, string][] = [["new", "Confirmed"], ["packed", "Packed"], ["out_for_delivery", "Out for Delivery"], ["delivered", "Delivered"]];
const TONE: Record<string, string> = {
  new: "bg-gray-200 text-gray-900", packed: "bg-blue-100 text-blue-800", out_for_delivery: "bg-amber-100 text-amber-800",
  delivered: "bg-emerald-100 text-emerald-700", pending: "bg-amber-100 text-amber-800", cancelled: "bg-red-100 text-red-700",
};

function when(iso: string) {
  return new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function Phone({ p }: { p: string }) {
  return (
    <a href={`https://wa.me/${waNumber(p)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-gray-600 hover:text-emerald-700">
      <MessageCircle size={13} className="text-emerald-600" />{p}
    </a>
  );
}

function Fulfil({ r, onChange }: { r: Row; onChange: (s: string) => void }) {
  const cancelled = r.fulfilment_status === "cancelled";
  const unpaid = r.payment_status !== "paid";
  if (cancelled || unpaid) {
    const k = cancelled ? "cancelled" : "pending";
    return <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${TONE[k]}`}>{cancelled ? "Cancelled" : "Pending"}</span>;
  }
  return (
    <select value={r.fulfilment_status} onChange={(e) => onChange(e.target.value)} className={`cursor-pointer rounded-full border-0 px-3 py-1.5 text-xs font-semibold outline-none ${TONE[r.fulfilment_status] ?? TONE.new}`}>
      {FUL.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
}

export default function OrdersPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [channel, setChannel] = useState("");
  const [payment, setPayment] = useState("");
  const [err, setErr] = useState("");
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const role = staffRole();
  const canVerify = role !== "inventory_manager";
  const canCancel = role === "owner";

  async function load() {
    const qs = new URLSearchParams();
    if (channel) qs.set("channel", channel);
    if (payment) qs.set("payment", payment);
    setRows(await aget<Row[]>(`/admin/orders/?${qs}`));
  }
  useEffect(() => { load().catch((e) => setErr(e.message)); /* eslint-disable-next-line */ }, [channel, payment]);

  async function setFulfil(r: Row, s: string) {
    setErr("");
    try { await apatch(`/admin/orders/${r.id}/`, { fulfilment_status: s }); await load(); } catch (e) { setErr((e as Error).message); }
  }

  function verify(r: Row) {
    const failed = r.payment_status === "failed";
    setConfirm({
      title: `Mark order #${r.order_number} as paid?`,
      body: `${failed ? "Paystack reported this payment as FAILED. " : "This payment has not been confirmed by Paystack. "}Only continue if you can see ${formatGHS(r.total)} in your own ${r.method.toUpperCase()} account or statement. This reduces stock, credits the video and reseller, and is written to the audit log.`,
      label: "Yes, mark as paid", danger: failed,
      run: async () => { await apost(`/admin/orders/${r.id}/mark-paid/`); },
    });
  }
  function cancel(r: Row) {
    setConfirm({
      title: `Cancel order #${r.order_number}?`,
      body: r.payment_status === "paid" ? "Stock is restored and any pending commission is removed. Refund the customer yourself from your Paystack dashboard." : "The order is closed and cannot be paid afterwards.",
      label: "Cancel order", danger: true,
      run: async () => {
        const x = await apost<{ warning: string | null }>(`/admin/orders/${r.id}/cancel/`);
        if (x.warning) window.alert(x.warning);
      },
    });
  }
  async function runConfirm() {
    const c = confirm; setConfirm(null);
    if (!c) return;
    setErr("");
    try { await c.run(); await load(); } catch (e) { setErr((e as Error).message); }
  }

  const sel = "rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm";
  const open = (r: Row) => r.payment_status !== "refunded" && r.fulfilment_status !== "cancelled";
  const actions = (r: Row) => (
    <div className="mt-1 flex flex-wrap gap-1">
      {r.payment_status !== "paid" && open(r) && canVerify && <button onClick={() => verify(r)} className="btn-apple-tactile whitespace-nowrap rounded-lg bg-[#111111] px-2.5 py-1 text-xs font-semibold text-white">Verify paid</button>}
      {open(r) && canCancel && <button onClick={() => cancel(r)} className="btn-apple-tactile whitespace-nowrap rounded-lg border border-red-300 px-2.5 py-1 text-xs font-semibold text-red-700">Cancel</button>}
    </div>
  );
  const source = (r: Row) => `${r.channel}${r.source ? ` - Video ${r.source}` : ""}${r.reseller ? ` - ${r.reseller}` : ""}`;

  return (
    <AdminShell>
      <h1 className="text-2xl">Unified Orders Queue</h1>
      <p className="text-sm text-slate-600">Storefront, WhatsApp-recorded and reseller orders in one ledger.</p>
      {err && <p className="mt-3 text-sm text-red-600">{err}</p>}

      <div className="mt-4 flex flex-wrap gap-3">
        <select value={channel} onChange={(e) => setChannel(e.target.value)} className={sel}>
          <option value="">All sources</option><option value="storefront">Storefront</option><option value="whatsapp">WhatsApp</option><option value="reseller">Reseller</option>
        </select>
        <select value={payment} onChange={(e) => setPayment(e.target.value)} className={sel}>
          <option value="">All payments</option><option value="pending">Pending</option><option value="paid">Paid</option><option value="failed">Failed</option><option value="refunded">Refunded</option>
        </select>
      </div>

      {rows.length === 0 && <p className="mt-6 text-sm text-slate-500">No orders match.</p>}

      <div className="mt-4 hidden w-full overflow-x-auto rounded-xl border border-gray-200 bg-white md:block">
        <table className="w-full min-w-0 text-sm">
          <thead className="bg-gray-50 text-left text-xs text-slate-500">
            <tr><th className="px-3 py-3">Order</th><th className="px-3 py-3">Source</th><th className="px-3 py-3">Customer</th><th className="px-3 py-3">Items</th><th className="px-3 py-3 text-right">Total</th><th className="px-3 py-3">Payment</th><th className="px-3 py-3">Fulfillment</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-gray-100 align-top">
                <td className="px-3 py-3 font-medium">#{r.order_number}<div className="text-xs font-normal text-slate-500">{when(r.created_at)}</div></td>
                <td className="px-3 py-3 text-xs capitalize">{source(r)}</td>
                <td className="px-3 py-3">{r.customer}<div><Phone p={r.phone} /></div></td>
                <td className="max-w-[200px] px-3 py-3 text-xs">{r.items}</td>
                <td className="whitespace-nowrap px-3 py-3 text-right">{formatGHS(r.total)}</td>
                <td className="px-3 py-3"><StatusPill status={r.payment_status} /><div className="mt-1 text-[11px] uppercase text-slate-500">{r.method}</div>{actions(r)}</td>
                <td className="px-3 py-3"><Fulfil r={r} onChange={(s) => setFulfil(r, s)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 space-y-3 md:hidden">
        {rows.map((r) => (
          <div key={r.id} className="rounded-xl border border-gray-200 bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <div><p className="font-semibold">#{r.order_number}</p><p className="text-xs text-slate-500">{when(r.created_at)}</p></div>
              <StatusPill status={r.payment_status} />
            </div>
            <p className="mt-2 text-sm">{r.customer}</p>
            <Phone p={r.phone} />
            <p className="mt-2 text-xs text-slate-600">{r.items}</p>
            <p className="mt-1 text-xs capitalize text-slate-500">{source(r)} &bull; {r.method.toUpperCase()}</p>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="price text-base">{formatGHS(r.total)}</span>
              <Fulfil r={r} onChange={(s) => setFulfil(r, s)} />
            </div>
            {actions(r)}
          </div>
        ))}
      </div>

      <ConfirmDialog open={!!confirm} danger={confirm?.danger} title={confirm?.title ?? ""} body={confirm?.body ?? ""} confirmLabel={confirm?.label} onCancel={() => setConfirm(null)} onConfirm={runConfirm} />
    </AdminShell>
  );
}