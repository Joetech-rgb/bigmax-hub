"use client";

import { useEffect, useState } from "react";
import AdminShell from "@/components/portal/AdminShell";
import StatusPill from "@/components/portal/StatusPill";
import { aget, apatch, apost, waNumber } from "@/lib/admin";
import { formatGHS } from "@/lib/format";

type R = {
  id: number; name: string; phone: string; city: string; social: string; status: string; code: string | null; rate: number;
  cold: boolean; last_active: string | null; created_at: string; pending: number; paid: number; orders: number;
};
type Creds = { group_url?: string; password: string | null; code: string; phone: string; name: string };
const tabs = [["applications", "Applications"], ["approved", "Approved"], ["payouts", "Payouts"]] as const;

export default function ResellersPage() {
  const [rows, setRows] = useState<R[]>([]);
  const [tab, setTab] = useState<(typeof tabs)[number][0]>("applications");
  const [cold, setCold] = useState(false);
  const [creds, setCreds] = useState<Creds | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";

  async function load() { setRows(await aget<R[]>("/admin/resellers/")); }
  useEffect(() => { load().catch((e) => setErr(e.message)); }, []);

  async function decide(r: R, action: string) {
    setErr(""); setMsg("");
    try {
      const x = await apost<Creds>(`/admin/resellers/${r.id}/decide/`, { action });
      if (action === "approve" || action === "reset_password") setCreds(x);
      await load();
    } catch (e) { setErr((e as Error).message); }
  }

  async function rate(r: R, v: string) {
    if (Number(v) === r.rate) return;
    try { await apatch(`/admin/resellers/${r.id}/`, { commission_rate: v }); setMsg(`Rate updated for ${r.name}.`); await load(); } catch (e) { setErr((e as Error).message); }
  }

  async function settle(r: R) {
    if (!window.confirm(`Mark ${formatGHS(r.pending)} as paid to ${r.name}? Only do this after you have sent the MoMo payment.`)) return;
    try { const x = await apost<{ settled: number }>(`/admin/resellers/${r.id}/settle/`); setMsg(`Settled ${formatGHS(x.settled)} for ${r.name}.`); await load(); } catch (e) { setErr((e as Error).message); }
  }

  const apps = rows.filter((r) => r.status === "pending");
  const approved = rows.filter((r) => r.status === "approved" && (!cold || r.cold));
  const payouts = rows.filter((r) => r.status === "approved" && r.pending > 0);
  const th = "p-3";

  return (
    <AdminShell>
      <h1 className="text-2xl">Reseller Approvals &amp; Payouts</h1>
      {msg && <p className="mt-3 rounded-control bg-green-50 p-3 text-sm text-green-700">{msg}</p>}
      {err && <p className="mt-3 text-sm text-red-600">{err}</p>}

      {creds && (
        <div className="animate-apple-modal mt-4 rounded-card border border-gold bg-gold/10 p-4 text-sm">
          <p className="font-semibold">Login for {creds.name} (shown once)</p>
          {creds.password ? (
            <>
              <p className="mt-1">Sign in with <b>{creds.phone}</b> and temporary password <b className="select-all">{creds.password}</b>. Referral code: <b>{creds.code}</b></p>
              <a target="_blank" className="btn-apple-tactile mt-3 inline-block rounded-control bg-wa px-4 py-2 font-semibold text-white"
                href={`https://wa.me/${waNumber(creds.phone)}?text=${encodeURIComponent(`Hi ${creds.name.split(" ")[0]}, you are approved as a BigMax Hub partner. Sign in at ${site}/reseller/login with ${creds.phone} and temporary password ${creds.password}. Your referral code is ${creds.code}.${creds.group_url ? ` Join our partner group: ${creds.group_url}` : ""}`)}`}>
                Send on WhatsApp
              </a>
            </>
          ) : <p className="mt-1">This reseller already has a login. Use Reset password if they forgot it.</p>}
          <button onClick={() => setCreds(null)} className="ml-3 text-xs underline">Dismiss</button>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {tabs.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`btn-apple-tactile rounded-full px-4 py-1.5 text-sm font-medium ${tab === k ? "bg-navy text-white" : "border border-line bg-white"}`}>
            {l}{k === "applications" && apps.length ? ` (${apps.length})` : ""}
          </button>
        ))}
        {tab === "approved" && <label className="ml-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={cold} onChange={(e) => setCold(e.target.checked)} /> Cold only (&gt;14 days inactive)</label>}
      </div>

      <div className="mt-4 overflow-x-auto rounded-card border border-line bg-white">
        {tab === "applications" && (
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-canvas text-left text-xs text-slate-500"><tr><th className={th}>Applicant</th><th className={th}>City</th><th className={th}>Social</th><th className={th}>Applied</th><th className={th} /></tr></thead>
            <tbody>
              {apps.length === 0 && <tr><td className="p-3 text-slate-500" colSpan={5}>No pending applications.</td></tr>}
              {apps.map((r) => (
                <tr key={r.id} className="border-t border-line">
                  <td className="p-3 font-medium">{r.name}<div className="text-xs font-normal text-slate-500">{r.phone}</div></td>
                  <td className="p-3">{r.city}</td><td className="p-3">{r.social || "-"}</td>
                  <td className="p-3">{new Date(r.created_at).toLocaleDateString("en-GH")}</td>
                  <td className="p-3"><div className="flex justify-end gap-2">
                    <button onClick={() => decide(r, "approve")} className="btn-apple-tactile rounded-control bg-cobalt px-3 py-1.5 text-xs font-semibold text-white">Approve</button>
                    <button onClick={() => decide(r, "reject")} className="btn-apple-tactile rounded-control border border-line px-3 py-1.5 text-xs font-semibold">Reject</button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === "approved" && (
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-canvas text-left text-xs text-slate-500"><tr><th className={th}>Reseller</th><th className={th}>Code</th><th className={th}>Rate %</th><th className={th}>Paid orders</th><th className={th}>Last active</th><th className={th} /></tr></thead>
            <tbody>
              {approved.length === 0 && <tr><td className="p-3 text-slate-500" colSpan={6}>Nobody here.</td></tr>}
              {approved.map((r) => (
                <tr key={r.id} className="border-t border-line">
                  <td className="p-3 font-medium">{r.name} {r.cold && <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">Cold</span>}<div className="text-xs font-normal text-slate-500">{r.phone}</div></td>
                  <td className="p-3">{r.code}</td>
                  <td className="p-3"><input key={r.rate} type="number" step="0.5" min="0" max="50" defaultValue={r.rate} onBlur={(e) => rate(r, e.target.value)} className="w-20 rounded-control border border-line px-2 py-1.5" /></td>
                  <td className="p-3">{r.orders}</td>
                  <td className="p-3">{r.last_active ? new Date(r.last_active).toLocaleDateString("en-GH") : "Never"}</td>
                  <td className="p-3 text-right"><button onClick={() => decide(r, "reset_password")} className="btn-apple-tactile rounded-control border border-line px-3 py-1.5 text-xs font-semibold">Reset password</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === "payouts" && (
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-canvas text-left text-xs text-slate-500"><tr><th className={th}>Reseller</th><th className={`${th} text-right`}>Pending</th><th className={`${th} text-right`}>Paid to date</th><th className={th}>Status</th><th className={th} /></tr></thead>
            <tbody>
              {payouts.length === 0 && <tr><td className="p-3 text-slate-500" colSpan={5}>No pending commissions.</td></tr>}
              {payouts.map((r) => (
                <tr key={r.id} className="border-t border-line">
                  <td className="p-3 font-medium">{r.name}<div className="text-xs font-normal text-slate-500">{r.phone}</div></td>
                  <td className="p-3 text-right font-semibold">{formatGHS(r.pending)}</td>
                  <td className="p-3 text-right">{formatGHS(r.paid)}</td>
                  <td className="p-3"><StatusPill status="pending" /></td>
                  <td className="p-3 text-right"><button onClick={() => settle(r)} className="btn-apple-tactile rounded-control bg-wa px-3 py-1.5 text-xs font-semibold text-white">Mark paid</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AdminShell>
  );
}