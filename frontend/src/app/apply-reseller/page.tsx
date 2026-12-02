"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import AttributionCapture from "@/components/shared/AttributionCapture";

const API = process.env.NEXT_PUBLIC_API_URL;
const field = "h-12 w-full rounded-2xl bg-[#F3F4F6] px-4 text-sm text-[#111111] outline-none focus:ring-2 focus:ring-[#111111]";

export default function ApplyReseller() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [social, setSocial] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    const local = phone.replace(/\D/g, "").replace(/^233/, "").replace(/^0/, "");
    if (local.length !== 9) { setErr("Enter a valid Ghana number, for example 24 000 0000."); return; }
    setBusy(true);
    try {
      const res = await fetch(`${API}/resellers/apply/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: name, phone: "0" + local, city, social }),
      });
      if (res.ok) setDone(true);
      else { const d = await res.json().catch(() => ({})); setErr(d.detail || "Something went wrong. Please try again."); }
    } catch {
      setErr("Could not reach the server. Check your connection and try again.");
    }
    setBusy(false);
  }

  return (
    <main className="flex min-h-screen justify-center bg-[#F3F4F6]">
      <Suspense fallback={null}><AttributionCapture /></Suspense>
      <div className="min-h-screen w-full max-w-md bg-white px-5 pb-10 pt-5">
        <Link href="/" aria-label="Back" className="btn-apple-tactile flex h-10 w-10 items-center justify-center rounded-full bg-[#F3F4F6]"><ArrowLeft size={18} /></Link>

        {done ? (
          <div className="animate-apple-modal mt-16 text-center">
            <h1 className="text-2xl text-[#111111]">Application received</h1>
            <p className="mt-2 text-sm text-[#6B7280]">We will review it and contact you on WhatsApp. Once approved you get your partner login, referral link and our partner group invite.</p>
            <Link href="/shop" className="btn-apple-tactile mt-6 inline-flex h-12 items-center rounded-full bg-[#111111] px-8 font-semibold text-white">Back to the shop</Link>
          </div>
        ) : (
          <form onSubmit={submit}>
            <p className="mt-8 text-xs font-semibold tracking-[0.35em] text-[#111111]">BIGMAX</p>
            <h1 className="mt-4 text-3xl leading-tight text-[#111111]">Ready to earn with BigMax? <span className="text-[#6B7280]">Get started.</span></h1>
            <span className="mt-3 inline-block rounded-full bg-[#F3F4F6] px-3 py-1 text-[10px] font-semibold tracking-wider text-[#111111]">RESELLER INTAKE</span>

            <label className="mt-6 block text-sm font-medium text-[#111111]">Full Name
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full Name" className={`${field} mt-1`} />
            </label>
            <label className="mt-4 block text-sm font-medium text-[#111111]">WhatsApp Number (+233)
              <span className="mt-1 flex h-12 items-center rounded-2xl bg-[#F3F4F6] pl-4 focus-within:ring-2 focus-within:ring-[#111111]">
                <span className="text-sm text-[#6B7280]">+233</span>
                <input required type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="24 000 0000" className="h-full w-full bg-transparent px-3 text-sm outline-none" />
              </span>
            </label>
            <label className="mt-4 block text-sm font-medium text-[#111111]">City (optional)
              <input value={city} onChange={(e) => setCity(e.target.value)} className={`${field} mt-1`} />
            </label>
            <label className="mt-4 block text-sm font-medium text-[#111111]">TikTok / Instagram handle (optional)
              <input value={social} onChange={(e) => setSocial(e.target.value)} placeholder="@yourhandle" className={`${field} mt-1`} />
            </label>

            <label className="mt-4 flex items-start gap-2 text-xs text-[#6B7280]">
              <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
              <span>I agree to the <Link href="/privacy" className="underline">privacy notice</Link> and consent to BigMax Hub using my data for this application under the Ghana Data Protection Act, 2012 (Act 843).</span>
            </label>

            {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
            <button disabled={busy} className="btn-apple-tactile mt-5 h-12 w-full rounded-full bg-[#111111] text-sm font-semibold text-white disabled:opacity-50">{busy ? "Submitting..." : "Submit Application"}</button>
            <p className="mt-4 text-center text-sm text-[#6B7280]">Already a reseller? <Link href="/reseller/login" className="font-semibold text-[#111111] underline">Log in</Link></p>
          </form>
        )}
      </div>
    </main>
  );
}