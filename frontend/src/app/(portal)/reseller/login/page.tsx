"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { login } from "@/lib/reseller";

export default function ResellerLogin() {
  const router = useRouter();
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const ok = await login(id, pw).catch(() => false);
    setBusy(false);
    if (ok) router.replace("/reseller"); else setErr("Invalid details, or your account is not approved yet.");
  }

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="hidden flex-col justify-center bg-navy p-12 text-white md:flex">
        <h1 className="text-3xl">BIGMAX <span className="text-gold">PARTNERS</span></h1>
        <p className="mt-3 max-w-sm text-white/70">Your tracked referral link, wholesale prices and commissions in one place.</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="animate-apple-modal w-full max-w-sm">
          <h2 className="text-2xl">Welcome Back, Partner</h2>
          <p className="mt-1 text-sm text-slate-600">Sign in to access your referral link and commissions.</p>
          <label className="mt-5 block text-sm font-medium">Phone Number or Email
            <input required value={id} onChange={(e) => setId(e.target.value)} className="touch-48 mt-1 w-full rounded-control border border-line px-3 outline-none focus:border-cobalt" />
          </label>
          <label className="mt-3 block text-sm font-medium">Password
            <input required type="password" value={pw} onChange={(e) => setPw(e.target.value)} className="touch-48 mt-1 w-full rounded-control border border-line px-3 outline-none focus:border-cobalt" />
          </label>
          {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
          <button disabled={busy} className="btn-apple-tactile touch-48 mt-5 w-full rounded-control bg-cobalt font-semibold text-white disabled:opacity-60">
            {busy ? "Signing in" : "Sign in to Portal"}
          </button>
          <div className="mt-6 flex items-center justify-between text-xs text-slate-600">
            <a href="/apply-reseller" className="text-cobalt underline">Apply to Become a Reseller</a>
            <span className="flex items-center gap-1"><ShieldCheck size={14} className="text-wa" /> Ghana Data Protection Act</span>
          </div>
        </form>
      </div>
    </div>
  );
}