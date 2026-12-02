"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { getStaffToken, staffLoginDetailed } from "@/lib/admin";

export default function AdminLogin() {
  const router = useRouter();
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (getStaffToken()) router.replace("/admin"); }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const r = await staffLoginDetailed(id, pw);
    setBusy(false);
    if (r.ok) router.replace(r.role === "inventory_manager" ? "/admin/products" : "/admin");
    else setErr(r.message);
  }

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="flex flex-col justify-center bg-neutral-950 px-6 py-5 text-white md:px-12 md:py-0">
        <h1 className="text-xl md:text-3xl">BIGMAX HUB</h1>
        <p className="mt-1 max-w-sm text-sm text-white/70 md:mt-3 md:text-base">Command your storefront, leads and resellers in one place.</p>
        <p className="mt-10 hidden text-xs text-white/50 md:block">All actions are logged in the Security Audit Trail.</p>
      </div>

      <div className="flex items-center justify-center bg-white p-6">
        <form onSubmit={submit} className="mx-auto w-full max-w-md">
          <Link href="/shop" className="text-sm text-gray-500 hover:text-gray-900">&larr; Back to BIGMAX Shop</Link>
          <h2 className="mt-4 text-2xl text-[#111111]">Staff &amp; Admin Sign In</h2>
          <label className="mt-5 block text-sm font-medium">Username or Email
            <input required autoFocus autoComplete="username" value={id} onChange={(e) => setId(e.target.value)} className="mt-1 h-12 w-full rounded-xl border border-gray-200 px-3 outline-none focus:border-[#111111]" />
          </label>
          <label className="mt-3 block text-sm font-medium">Password
            <span className="relative mt-1 block">
              <input required type={show ? "text" : "password"} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} className="h-12 w-full rounded-xl border border-gray-200 px-3 pr-11 outline-none focus:border-[#111111]" />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-3.5 text-gray-500">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </span>
          </label>
          {err && <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{err}</p>}
          <button disabled={busy} className="btn-apple-tactile mt-5 h-12 w-full rounded-full bg-[#111111] font-semibold text-white disabled:opacity-60">{busy ? "Signing in..." : "Sign in to Dashboard"}</button>
        </form>
      </div>
    </div>
  );
}