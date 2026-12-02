"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, CreditCard, Lock, Minus, Plus, X } from "lucide-react";
import { useCart, setQty, removeItem } from "@/lib/cart";
import { createOrder, getOrder, type PayMethod } from "@/lib/api";
import { quoteCart, type Quote } from "@/lib/quote";
import { formatGHS } from "@/lib/format";
import ProductFallback from "@/components/shared/ProductFallback";

type Step = "cart" | "pay" | "pending" | "redirect" | "failed" | "timeout";
const AREAS: [string, string][] = [["accra", "Accra"], ["kumasi", "Kumasi"], ["other", "Other regions"]];

const METHODS: { id: PayMethod; label: string; badge: string; tone: string; ph: string }[] = [
  { id: "mtn", label: "MTN MoMo", badge: "MoMo", tone: "bg-[#FFCC00] text-[#111111]", ph: "024 XXX XXXX" },
  { id: "telecel", label: "Telecel Cash", badge: "T", tone: "bg-[#E60000] text-white", ph: "020 XXX XXXX" },
  { id: "at", label: "AT Money", badge: "AT", tone: "bg-[#111111] text-white", ph: "027 XXX XXXX" },
  { id: "card", label: "Card", badge: "", tone: "bg-[#F3F4F6] text-[#111111]", ph: "024 XXX XXXX" },
];

function fmtPhone(v: string) {
  let d = v.replace(/\D/g, "");
  if (d.startsWith("233")) d = d.slice(3);
  if (d.length && !d.startsWith("0")) d = "0" + d;
  d = d.slice(0, 10);
  return [d.slice(0, 3), d.slice(3, 6), d.slice(6)].filter(Boolean).join(" ");
}

const field = "h-12 w-full rounded-xl bg-[#F3F4F6] px-4 text-sm text-[#111111] outline-none focus:ring-2 focus:ring-[#111111]";

export default function CartDrawer() {
  const router = useRouter();
  const items = useCart();
  const sig = items.map((i) => i.key + ":" + i.qty).join("|");

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("cart");
  const [area, setArea] = useState("accra");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [method, setMethod] = useState<PayMethod>("mtn");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [orderNo, setOrderNo] = useState("");

  useEffect(() => {
    const onOpen = () => { setOpen(true); setStep((s) => (s === "pending" || s === "redirect" ? s : "cart")); };
    window.addEventListener("open-cart", onOpen);
    return () => window.removeEventListener("open-cart", onOpen);
  }, []);

  useEffect(() => {
    if (!open || items.length === 0) { setQuote(null); return; }
    let stop = false;
    quoteCart(items, "", area).then((q) => { if (!stop) { setQuote(q); setErr(""); } }).catch((e) => { if (!stop) setErr(e.message); });
    return () => { stop = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, sig, area]);

  if (!open) return null;

  const price = new Map((quote?.lines ?? []).map((l) => [l.key, l.price]));
  const total = quote?.total ?? 0;
  const areaLabel = AREAS.find(([v]) => v === area)?.[1] ?? "Accra";
  const deliveryLabel = area === "other" ? "Delivery - Other regions" : `Same-Day Delivery - ${areaLabel}`;
  const m = METHODS.find((x) => x.id === method)!;
  const isCard = method === "card";
  const close = () => setOpen(false);

  async function poll(orderNumber: string) {
    const deadline = Date.now() + 120000;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 2000));
      const o = await getOrder(orderNumber, phone);
      if (!o) continue;
      if (o.status === "failed") { setStep("failed"); return; }
      if (o.status !== "pending_payment") {
        try { localStorage.setItem("bigmax_cart", "[]"); } catch {}
        window.dispatchEvent(new Event("cart-change"));
        setOpen(false); setStep("cart");
        router.push(`/order/success?order=${o.order_number}`);
        return;
      }
    }
    setStep("timeout");
  }

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    if (!quote || items.length === 0) return;
    if (phone.replace(/\D/g, "").length !== 10) { setErr("Enter a 10-digit Ghana phone number, like 024 123 4567."); return; }
    setErr(""); setBusy(true);
    try {
      const order = await createOrder({ name, phone, address, method, items, area });
      setOrderNo(order.order_number);
      if ((order as { authorization_url?: string | null }).authorization_url) { setStep("redirect"); return; }
      setStep("pending");
      poll(order.order_number);
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const title = step === "cart" ? "Shopping bag" : step === "pay" ? "Checkout" : "Payment";

  return (
    <div className="fixed inset-0 z-50 bg-black/45" onClick={close}>
      <aside onClick={(e) => e.stopPropagation()} className="animate-sheet fixed inset-x-0 bottom-0 flex max-h-[92vh] flex-col rounded-t-3xl bg-white md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[440px] md:rounded-none">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] p-4">
          <div className="flex items-center gap-2">
            {step === "pay" && <button onClick={() => setStep("cart")} aria-label="Back"><ArrowLeft size={18} /></button>}
            <h3 className="text-lg text-[#111111]">{title}</h3>
          </div>
          <button onClick={close} aria-label="Close"><X size={20} /></button>
        </div>

        {step === "cart" && (
          <>
            <div className="flex-1 overflow-y-auto p-4">
              {items.length === 0 && (
                <div className="py-10 text-center">
                  <p className="text-sm text-[#6B7280]">Your bag is empty.</p>
                  <Link href="/shop" onClick={close} className="btn-apple-tactile mt-4 inline-flex h-11 items-center rounded-full bg-[#111111] px-6 text-sm font-semibold text-white">Browse the shop</Link>
                </div>
              )}
              {items.map((i) => (
                <div key={i.key} className="mb-3 flex gap-3 rounded-2xl bg-[#F3F4F6] p-3">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white">
                    {i.image ? <img src={i.image} alt="" className="h-full w-full object-contain p-1" /> : <ProductFallback name={i.name} small />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#111111]">{i.name}</p>
                    {i.variant && <p className="text-xs text-[#6B7280]">{i.variant}</p>}
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="price text-sm">{formatGHS(price.get(i.key) ?? i.price)}</span>
                      <span className="flex items-center gap-2">
                        <button onClick={() => setQty(i.key, i.qty - 1)} aria-label="Less" className="flex h-7 w-7 items-center justify-center rounded-full bg-white"><Minus size={14} /></button>
                        <span className="w-4 text-center text-sm">{i.qty}</span>
                        <button onClick={() => setQty(i.key, i.qty + 1)} aria-label="More" className="flex h-7 w-7 items-center justify-center rounded-full bg-white"><Plus size={14} /></button>
                        <button onClick={() => removeItem(i.key)} aria-label="Remove" className="ml-1 text-[#6B7280]"><X size={15} /></button>
                      </span>
                    </div>
                  </div>
                </div>
              ))}
              {items.length > 0 && (
                <label className="mt-2 block text-xs font-medium text-[#6B7280]">Deliver to
                  <select value={area} onChange={(e) => setArea(e.target.value)} className={`${field} mt-1`}>{AREAS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                </label>
              )}
            </div>
            {items.length > 0 && (
              <div className="border-t border-[#E5E7EB] p-4">
                <div className="flex justify-between text-sm text-[#6B7280]"><span>Subtotal</span><span className="price">{quote ? formatGHS(quote.subtotal) : "-"}</span></div>
                <div className="mt-1 flex justify-between text-sm text-[#6B7280]"><span>{deliveryLabel}</span><span className="price">{quote ? formatGHS(quote.delivery) : "-"}</span></div>
                <div className="mt-2 flex justify-between border-t border-[#E5E7EB] pt-2 font-bold text-[#111111]"><span>Total</span><span className="price">{quote ? formatGHS(quote.total) : "-"}</span></div>
                {err && <p className="mt-2 text-xs text-red-600">{err}</p>}
                <button disabled={!quote} onClick={() => { setErr(""); setStep("pay"); }} className="btn-apple-tactile mt-3 h-12 w-full rounded-full bg-[#111111] text-sm font-semibold text-white disabled:opacity-40">Checkout</button>
                <Link href="/cart" onClick={close} className="mt-2 block text-center text-xs text-[#6B7280] underline">Have a promo code? Open the full cart</Link>
              </div>
            )}
          </>
        )}

        {step === "pay" && (
          <form onSubmit={pay} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 overflow-y-auto p-4">
              <div className="rounded-2xl bg-[#F3F4F6] p-3 text-sm">
                {items.map((i) => (
                  <div key={i.key} className="flex justify-between gap-3 py-0.5">
                    <span className="truncate">{i.name}{i.qty > 1 ? ` x${i.qty}` : ""}</span>
                    <span className="price shrink-0">{formatGHS((price.get(i.key) ?? i.price) * i.qty)}</span>
                  </div>
                ))}
                <div className="mt-1 flex justify-between border-t border-[#E5E7EB] pt-1 text-[#6B7280]"><span>{deliveryLabel}</span><span className="price">{quote ? formatGHS(quote.delivery) : "-"}</span></div>
                <div className="mt-1 flex justify-between font-bold text-[#111111]"><span>Total</span><span className="price">{quote ? formatGHS(quote.total) : "-"}</span></div>
              </div>

              <p className="mt-4 text-sm font-semibold text-[#111111]">Payment method</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {METHODS.map((x) => (
                  <button key={x.id} type="button" onClick={() => setMethod(x.id)} className={`btn-apple-tactile relative flex h-14 items-center gap-2 rounded-xl border px-3 text-left text-sm font-medium ${method === x.id ? "border-[#111111] bg-[#F3F4F6]" : "border-[#E5E7EB]"}`}>
                    <span className={`flex h-8 min-w-8 items-center justify-center rounded-lg px-1 text-[10px] font-bold ${x.tone}`}>{x.id === "card" ? <CreditCard size={16} /> : x.badge}</span>
                    <span>{x.label}</span>
                    {method === x.id && <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-[#111111] text-white"><Check size={11} /></span>}
                  </button>
                ))}
              </div>

              <div className="mt-4 space-y-2">
                <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className={field} />
                <label className="block text-xs font-medium text-[#6B7280]">{isCard ? "Phone number" : `${m.label} number`}
                  <input required type="tel" inputMode="numeric" autoComplete="tel" value={phone} onChange={(e) => setPhone(fmtPhone(e.target.value))} placeholder={m.ph} className={`${field} mt-1`} />
                </label>
                <textarea required value={address} onChange={(e) => setAddress(e.target.value)} rows={2} placeholder="Delivery address: area, street, landmark" className="w-full rounded-xl bg-[#F3F4F6] p-4 text-sm outline-none focus:ring-2 focus:ring-[#111111]" />
              </div>

              <p className="mt-2 text-xs text-[#6B7280]">{isCard ? "You will enter your card details on Paystack's secure page. We never see or store your card number." : "You will get a prompt on your phone. Approve it with your PIN."}</p>

              <label className="mt-3 flex items-start gap-2 text-xs text-[#6B7280]">
                <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
                <span>I consent to BigMax Hub using my details under the Ghana Data Protection Act, 2012 (Act 843). <Link href="/privacy" className="underline">Privacy notice</Link></span>
              </label>
            </div>

            <div className="border-t border-[#E5E7EB] p-4">
              <p className="mb-2 flex items-center justify-center gap-1.5 text-xs text-[#6B7280]"><Lock size={13} /> Your information is secure</p>
              {err && <p className="mb-2 text-xs text-red-600">{err}</p>}
              <button type="submit" disabled={!quote || busy} className="btn-apple-tactile h-12 w-full rounded-full bg-[#111111] text-sm font-semibold text-white disabled:opacity-40">{busy ? "Starting payment..." : `Pay ${quote ? formatGHS(quote.total) : ""}`}</button>
              <p className="mt-2 text-center text-[11px] uppercase tracking-wider text-[#6B7280]">Secure Checkout</p>
            </div>
          </form>
        )}

        {(step === "pending" || step === "redirect" || step === "failed" || step === "timeout") && (
          <div className="flex-1 overflow-y-auto p-6 text-center">
            {step === "redirect" && <><h3 className="text-xl">Opening secure payment...</h3><p className="mt-2 text-sm text-[#6B7280]">You are being taken to the card payment page.</p></>}
            {step === "pending" && (
              <>
                <div className="animate-untouched-lead mx-auto h-4 w-4 rounded-full bg-[#111111]" />
                <h3 className="mt-4 text-xl">Approve the payment on your phone</h3>
                <p className="mt-2 text-sm text-[#6B7280]">We sent a prompt to {phone}. Enter your PIN to confirm {formatGHS(total)}. Keep this open.</p>
                <p className="mt-2 text-xs text-[#6B7280]">Order {orderNo}</p>
              </>
            )}
            {step === "failed" && <><h3 className="text-xl">Payment did not go through</h3><p className="mt-2 text-sm text-[#6B7280]">You have not been charged. Check your balance or try another method.</p></>}
            {step === "timeout" && <><h3 className="text-xl">We did not get your approval in time</h3><p className="mt-2 text-sm text-[#6B7280]">If money left your account, track order {orderNo} with your phone number. Otherwise try again.</p></>}
            {(step === "failed" || step === "timeout") && <button onClick={() => setStep("pay")} className="btn-apple-tactile mt-6 h-12 rounded-full bg-[#111111] px-8 font-semibold text-white">Try again</button>}
          </div>
        )}
      </aside>
    </div>
  );
}