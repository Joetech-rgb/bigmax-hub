"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, MessageCircle, Minus, Plus, X } from "lucide-react";
import { useCart, setQty, removeItem } from "@/lib/cart";
import { createOrder, getOrder, type PayMethod } from "@/lib/api";
import { quoteCart, type Quote } from "@/lib/quote";
import { openLead } from "@/lib/lead";
import { formatGHS } from "@/lib/format";

type Phase = "form" | "pending" | "redirect" | "failed" | "timeout";
const AREAS = [["accra", "Accra"], ["kumasi", "Kumasi"], ["other", "Other regions"]];
const NETWORKS: [PayMethod, string][] = [["mtn", "MTN"], ["telecel", "Telecel"], ["at", "AT"]];
const field = "h-12 w-full rounded-2xl bg-[#F3F4F6] px-4 text-sm text-[#111111] outline-none focus:ring-2 focus:ring-[#111111]";

export default function CartPage() {
  const router = useRouter();
  const items = useCart();
  const sig = items.map((i) => i.key + ":" + i.qty).join("|");

  const [codeIn, setCodeIn] = useState("");
  const [applied, setApplied] = useState("");
  const [area, setArea] = useState("accra");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [qErr, setQErr] = useState("");

  const [group, setGroup] = useState<"momo" | "card">("momo");
  const [net, setNet] = useState<PayMethod>("mtn");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [consent, setConsent] = useState(false);

  const [phase, setPhase] = useState<Phase>("form");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [orderNo, setOrderNo] = useState("");

  useEffect(() => {
    if (items.length === 0) { setQuote(null); setQErr(""); return; }
    let stop = false;
    quoteCart(items, applied, area)
      .then((q) => { if (!stop) { setQuote(q); setQErr(""); } })
      .catch((e) => { if (!stop) { setQuote(null); setQErr(e.message); } });
    return () => { stop = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, applied, area]);

  const price = new Map((quote?.lines ?? []).map((l) => [l.key, l.price]));
  const total = quote?.total ?? 0;
  const promoOk = !!quote?.promo?.ok;

  async function poll(orderNumber: string) {
    const deadline = Date.now() + 120000;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 2000));
      const o = await getOrder(orderNumber, phone);
      if (!o) continue;
      if (o.status === "failed") { setPhase("failed"); return; }
      if (o.status !== "pending_payment") {
        try { localStorage.setItem("bigmax_cart", "[]"); } catch {}
        window.dispatchEvent(new Event("cart-change"));
        router.push(`/order/success?order=${o.order_number}`);
        return;
      }
    }
    setPhase("timeout");
  }

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    if (!quote || items.length === 0) return;
    setErr(""); setBusy(true);
    try {
      const method: PayMethod = group === "card" ? "card" : net;
      const order = await createOrder({
        name, phone, email: email || undefined, address, method, items,
        promo_code: promoOk ? applied : undefined, area,
      });
      setOrderNo(order.order_number);
      if ((order as { authorization_url?: string | null }).authorization_url) { setPhase("redirect"); return; }
      setPhase("pending");
      poll(order.order_number);
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function whatsappOrder() {
    const summary = items.map((i) => `${i.name}${i.variant ? ` (${i.variant})` : ""} x${i.qty}`).join(", ");
    openLead({ interest: "Retail", product: summary });
  }

  if (phase !== "form") {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl bg-white p-8">
          {phase === "redirect" && <><h1 className="text-xl">Opening secure payment...</h1><p className="mt-2 text-sm text-[#6B7280]">You are being taken to the card payment page.</p></>}
          {phase === "pending" && (
            <>
              <div className="animate-untouched-lead mx-auto h-4 w-4 rounded-full bg-[#111111]" />
              <h1 className="mt-4 text-xl">Approve the payment on your phone</h1>
              <p className="mt-2 text-sm text-[#6B7280]">We sent a prompt to {phone}. Enter your PIN to confirm {formatGHS(total)}. Keep this page open.</p>
              <p className="mt-2 text-xs text-[#6B7280]">Order {orderNo}</p>
            </>
          )}
          {phase === "failed" && <><h1 className="text-xl">Payment did not go through</h1><p className="mt-2 text-sm text-[#6B7280]">You have not been charged. Check your balance or try another method.</p></>}
          {phase === "timeout" && <><h1 className="text-xl">We did not get your approval in time</h1><p className="mt-2 text-sm text-[#6B7280]">If money left your account, track order {orderNo} with your phone number. Otherwise try again.</p></>}
          {(phase === "failed" || phase === "timeout") && (
            <button onClick={() => setPhase("form")} className="btn-apple-tactile mt-6 h-12 rounded-full bg-[#111111] px-8 font-semibold text-white">Try again</button>
          )}
        </div>
      </main>
    );
  }

  return (
    <form onSubmit={pay} className="mx-auto max-w-2xl px-4 pt-4">
      <header className="flex items-center justify-between">
        <Link href="/shop" aria-label="Back" className="btn-apple-tactile flex h-10 w-10 items-center justify-center rounded-full bg-white"><ArrowLeft size={18} /></Link>
        <span className="text-sm font-semibold tracking-[0.3em] text-[#111111]">BIGMAX</span>
        <span className="text-sm text-[#6B7280]">Cart ({items.reduce((s, i) => s + i.qty, 0)})</span>
      </header>

      {items.length === 0 ? (
        <div className="mt-10 rounded-3xl bg-white p-8 text-center">
          <p className="text-[#111111]">Your cart is empty.</p>
          <Link href="/shop" className="btn-apple-tactile mt-4 inline-flex h-12 items-center rounded-full bg-[#111111] px-8 font-semibold text-white">Browse the shop</Link>
        </div>
      ) : (
        <>
          <section className="mt-4 space-y-3">
            {items.map((i) => (
              <div key={i.key} className="relative flex gap-3 rounded-2xl bg-white p-3">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F3F4F6]">
                  {i.image ? <img src={i.image} alt={i.name} className="h-full w-full object-contain p-1" /> : <span className="text-[10px] text-[#6B7280]">no photo</span>}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate pr-6 text-sm font-semibold text-[#111111]">{i.name}</p>
                  {i.variant && <p className="text-xs text-[#6B7280]">{i.variant}</p>}
                  <div className="mt-2 flex items-center justify-between">
                    <span className="price text-sm">{formatGHS(price.get(i.key) ?? i.price)}</span>
                    <span className="flex items-center gap-2 rounded-full bg-[#F3F4F6] px-1 py-1">
                      <button type="button" onClick={() => setQty(i.key, i.qty - 1)} aria-label="Less" className="flex h-7 w-7 items-center justify-center rounded-full bg-white"><Minus size={14} /></button>
                      <span className="w-4 text-center text-sm">{i.qty}</span>
                      <button type="button" onClick={() => setQty(i.key, i.qty + 1)} aria-label="More" className="flex h-7 w-7 items-center justify-center rounded-full bg-white"><Plus size={14} /></button>
                    </span>
                  </div>
                </div>
                <button type="button" onClick={() => removeItem(i.key)} aria-label="Remove" className="absolute right-2 top-2 text-[#6B7280]"><X size={16} /></button>
              </div>
            ))}
          </section>

          <section className="mt-4 rounded-2xl bg-white p-4">
            <p className="text-sm font-semibold text-[#111111]">Promo code</p>
            <div className="mt-2 flex gap-2">
              <input value={codeIn} onChange={(e) => setCodeIn(e.target.value)} placeholder="Enter code" className={field} />
              <button type="button" onClick={() => setApplied(codeIn.trim())} className="btn-apple-tactile h-12 shrink-0 rounded-full bg-[#111111] px-5 text-sm font-semibold text-white">Apply</button>
            </div>
            {quote?.promo && <p className={`mt-2 text-xs ${quote.promo.ok ? "text-green-700" : "text-red-600"}`}>{quote.promo.message}</p>}
            {applied && <button type="button" onClick={() => { setApplied(""); setCodeIn(""); }} className="mt-1 text-xs text-[#6B7280] underline">Remove code</button>}
          </section>

          <section className="mt-4 rounded-2xl bg-white p-4">
            <p className="text-sm font-semibold text-[#111111]">Delivery details</p>
            <div className="mt-2 space-y-2">
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className={field} />
              <input required type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone (your MoMo number)" className={field} />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email (optional, for receipt)" className={field} />
              <select value={area} onChange={(e) => setArea(e.target.value)} className={field}>{AREAS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              <textarea required value={address} onChange={(e) => setAddress(e.target.value)} rows={2} placeholder="Area, street, landmark" className="w-full rounded-2xl bg-[#F3F4F6] p-4 text-sm outline-none focus:ring-2 focus:ring-[#111111]" />
            </div>
          </section>

          <section className="mt-4 rounded-2xl bg-white p-4">
            <p className="text-sm font-semibold text-[#111111]">Payment method</p>
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={() => setGroup("momo")} className={`btn-apple-tactile h-11 flex-1 rounded-full px-2 text-xs font-semibold ${group === "momo" ? "bg-[#111111] text-white" : "border border-[#E5E7EB] text-[#111111]"}`}>Mobile Money</button>
              <button type="button" onClick={() => setGroup("card")} className={`btn-apple-tactile h-11 flex-1 rounded-full px-2 text-xs font-semibold ${group === "card" ? "bg-[#111111] text-white" : "border border-[#E5E7EB] text-[#111111]"}`}>Card / Bank</button>
            </div>
            {group === "momo" && (
              <div className="mt-3 flex gap-2">
                {NETWORKS.map(([v, l]) => (
                  <button key={v} type="button" onClick={() => setNet(v)} className={`btn-apple-tactile h-10 flex-1 rounded-full text-xs font-semibold ${net === v ? "bg-[#F3F4F6] ring-2 ring-[#111111]" : "bg-[#F3F4F6] text-[#6B7280]"}`}>{l}</button>
                ))}
              </div>
            )}
            <p className="mt-2 text-xs text-[#6B7280]">{group === "momo" ? "You will get a prompt on your phone to approve." : "You will be taken to Paystack to pay securely."}</p>
          </section>

          <section className="mt-4 rounded-2xl bg-white p-4 text-sm">
            <p className="font-semibold text-[#111111]">Order summary</p>
            <div className="mt-2 flex justify-between text-[#6B7280]"><span>Subtotal</span><span className="price">{quote ? formatGHS(quote.subtotal) : "-"}</span></div>
            {!!quote?.discount && <div className="mt-1 flex justify-between text-[#6B7280]"><span>Discount</span><span className="price">- {formatGHS(quote.discount)}</span></div>}
            <div className="mt-1 flex justify-between text-[#6B7280]"><span>Delivery</span><span className="price">{quote ? (quote.delivery ? formatGHS(quote.delivery) : "Free") : "-"}</span></div>
            <div className="mt-3 flex justify-between border-t border-[#E5E7EB] pt-3 font-semibold text-[#111111]"><span>Total</span><span className="price">{quote ? formatGHS(quote.total) : "-"}</span></div>
          </section>

          <label className="mt-4 flex items-start gap-2 px-1 text-xs text-[#6B7280]">
            <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
            <span>I consent to BigMax Hub using my details under the Ghana Data Protection Act, 2012 (Act 843). <Link href="/privacy" className="underline">Privacy notice</Link></span>
          </label>

          {(qErr || err) && <p className="mt-3 px-1 text-sm text-red-600">{qErr || err}</p>}

          <div className="mt-4 flex gap-3">
            <button type="submit" disabled={!quote || busy} className="btn-apple-tactile h-12 flex-1 rounded-full bg-[#111111] text-sm font-semibold text-white disabled:opacity-40">
              {busy ? "Starting payment..." : `Pay ${quote ? formatGHS(quote.total) : ""}`}
            </button>
            <button type="button" onClick={whatsappOrder} aria-label="Order on WhatsApp" className="btn-apple-tactile flex h-12 w-12 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#111111]"><MessageCircle size={20} /></button>
          </div>
        </>
      )}
    </form>
  );
}