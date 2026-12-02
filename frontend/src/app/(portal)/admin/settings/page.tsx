"use client";

import { useEffect, useState } from "react";
import AdminShell from "@/components/portal/AdminShell";
import { aget, apatch, apost } from "@/lib/admin";

type U = { id: number; username: string; email: string; role: string | null; active: boolean; superuser: boolean; last_login: string | null };
type A = { id: number; at: string; actor: string; action: string; entity: string; changes: Record<string, unknown> };
const ROLES = [["owner", "Owner"], ["sales_agent", "Sales Agent"], ["inventory_manager", "Inventory Manager"]];

export default function SettingsPage() {
  const [users, setUsers] = useState<U[]>([]);
  const [logs, setLogs] = useState<A[]>([]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [f, setF] = useState({ username: "", email: "", role: "sales_agent" });
  const [cred, setCred] = useState<{ username: string; password: string } | null>(null);
  const [err, setErr] = useState("");

  async function loadUsers() { setUsers(await aget<U[]>("/admin/staff/")); }
  async function loadLogs() { setLogs(await aget<A[]>(`/admin/audit/?q=${encodeURIComponent(q)}`)); }
  useEffect(() => { loadUsers().catch((e) => setErr(e.message)); }, []);
  useEffect(() => { loadLogs().catch((e) => setErr(e.message)); /* eslint-disable-next-line */ }, [q]);

  async function create(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    try { const x = await apost<{ username: string; password: string }>("/admin/staff/", f); setCred(x); setF({ username: "", email: "", role: "sales_agent" }); await loadUsers(); await loadLogs(); } catch (x) { setErr((x as Error).message); }
  }
  async function patch(u: U, body: object) {
    setErr("");
    try { await apatch(`/admin/staff/${u.id}/`, body); await loadUsers(); await loadLogs(); } catch (x) { setErr((x as Error).message); }
  }
  async function reset(u: U) {
    setErr("");
    try { const x = await apost<{ username: string; password: string }>(`/admin/staff/${u.id}/reset-password/`); setCred(x); await loadLogs(); } catch (e) { setErr((e as Error).message); }
  }

  const input = "touch-48 mt-1 w-full rounded-control border border-line bg-white px-3 outline-none focus:border-cobalt";

  return (
    <AdminShell>
      <h1 className="text-2xl">Staff Roles &amp; Security Audit Log</h1>
      {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
      {cred && (
        <div className="animate-apple-modal mt-4 rounded-card border border-gold bg-gold/10 p-4 text-sm">
          Temporary password for <b>{cred.username}</b> (shown once): <b className="select-all">{cred.password}</b>
          <button onClick={() => setCred(null)} className="ml-3 text-xs underline">Dismiss</button>
        </div>
      )}

      <div className="mt-5 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="overflow-x-auto rounded-card border border-line bg-white">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-canvas text-left text-xs text-slate-500"><tr><th className="p-3">Staff</th><th className="p-3">Role</th><th className="p-3">Access</th><th className="p-3" /></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-line">
                  <td className="p-3 font-medium">{u.username}<div className="text-xs font-normal text-slate-500">{u.email || "no email"}</div></td>
                  <td className="p-3">
                    {u.superuser ? <span className="text-xs text-slate-500">Owner (superuser)</span> : (
                      <select value={u.role ?? ""} onChange={(e) => patch(u, { role: e.target.value })} className="rounded-control border border-line bg-white px-2 py-1.5">
                        {ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </select>
                    )}
                  </td>
                  <td className="p-3">{!u.superuser && <button onClick={() => patch(u, { active: !u.active })} className={`btn-apple-tactile rounded-full px-3 py-1 text-xs font-semibold ${u.active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>{u.active ? "Active" : "Disabled"}</button>}</td>
                  <td className="p-3 text-right"><button onClick={() => reset(u)} className="text-xs text-cobalt underline">Reset password</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form onSubmit={create} className="h-fit rounded-card border border-line bg-white p-5">
          <h2 className="text-lg">Add staff</h2>
          <label className="mt-3 block text-sm font-medium">Username<input required value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} className={input} /></label>
          <label className="mt-3 block text-sm font-medium">Email (optional)<input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={input} /></label>
          <label className="mt-3 block text-sm font-medium">Role
            <select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} className={input}>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
          <button className="btn-apple-tactile touch-48 mt-4 w-full rounded-control bg-cobalt font-semibold text-white">Create login</button>
        </form>
      </div>

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg">Audit log</h2>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by action" className="rounded-control border border-line bg-white px-3 py-2 text-sm" />
        </div>
        <div className="mt-3 overflow-x-auto rounded-card border border-line bg-white">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-canvas text-left text-xs text-slate-500"><tr><th className="p-3">When</th><th className="p-3">Who</th><th className="p-3">Action</th><th className="p-3">Record</th></tr></thead>
            <tbody>
              {logs.map((a) => (
                <tr key={a.id} onClick={() => setOpen(open === a.id ? null : a.id)} className="cursor-pointer border-t border-line align-top hover:bg-canvas">
                  <td className="p-3 whitespace-nowrap">{new Date(a.at).toLocaleString("en-GH")}</td>
                  <td className="p-3">{a.actor}</td>
                  <td className="p-3 font-medium">{a.action}
                    {open === a.id && <pre className="animate-apple-modal mt-2 overflow-x-auto rounded-control bg-canvas p-3 text-xs font-normal">{JSON.stringify(a.changes, null, 2)}</pre>}
                  </td>
                  <td className="p-3">{a.entity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AdminShell>
  );
}