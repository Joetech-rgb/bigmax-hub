"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { getOrder, type Order } from "@/lib/api";
import { formatGHS } from "@/lib/format";

function Receipt() {
  const sp = useSearchParams();
  const num = sp.get("order") ?? "";
  const [o, setO] = useState<Order | null>(null);

  useEffect(() => { if (num) getOrder(num).then(setO); }, [num]);

  if (!o) return <main className="mx-auto max-w-md px-4 py-20 text-center text-sm text-slate-500">Loading your receipt</main>;

  const msg = `Hi BigMax Hub, I just paid for order ${o.order_number}. Please send me delivery updates.`;

  return (
    <main className="mx-auto max-w-md px-4 py-12 text-center">
      <CheckCircle2 size={56} className="mx-auto text-wa" />
      <h1 className="mt-3 text-2xl">Payment Confirmed!</h1>
      <p className="mt-1 text-sm text-slate-600">Order ID: <span className="font-semibold">#{o.order_number}</span></p>
      {o.source && <span className="mt-2 inline-block rounded-full bg-sky px-3 py-1 text-xs font-semibold text-navy">Source: TikTok  Video {o.source}</span>}

      <div className="mt-6 rounded-card border border-line p-4 text-left text-sm">
        <p className="font-semibold">Delivery to</p>
        <p className="text-slate-600">{o.name}, {o.address}</p>
        {o.items.map((i) => (
          <div key={i.slug} className="mt-3 flex justify-between">
            <span>{i.name}  {i.qty}</span>
            <span className="price">{formatGHS(i.price * i.qty)}</span>
          </div>
        ))}
        {!!o.discount && <div className="mt-3 flex justify-between text-slate-600"><span>Discount</span><span className="price">- {formatGHS(o.discount)}</span></div>}
        {o.delivery !== undefined && <div className="mt-1 flex justify-between text-slate-600"><span>Delivery</span><span className="price">{o.delivery ? formatGHS(o.delivery) : "Free"}</span></div>}
        <div className="mt-3 flex justify-between border-t border-line pt-3 font-semibold">
          <span>Total</span><span className="price">{formatGHS(o.total)}</span>
        </div>
      </div>

      <a href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`} target="_blank" className="btn-apple-tactile touch-48 mt-6 flex items-center justify-center rounded-control bg-wa font-semibold text-white">
        Get Updates on WhatsApp
      </a>
      <a href="/track" className="mt-3 block text-sm text-cobalt underline">Track this order</a>
    </main>
  );
}

export default function SuccessPage() {
  return <Suspense fallback={null}><Receipt /></Suspense>;
}