"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { getOrder, type Order, type OrderStatus } from "@/lib/api";

const steps: { key: OrderStatus[]; label: string }[] = [
  { key: ["paid"], label: "Order Confirmed" },
  { key: ["packed"], label: "Packed" },
  { key: ["out_for_delivery"], label: "Out for Delivery" },
  { key: ["delivered"], label: "Delivered" },
];

function stepIndex(s: OrderStatus) {
  const i = steps.findIndex((x) => x.key.includes(s));
  return i === -1 ? -1 : i;
}

export default function TrackPage() {
  const [num, setNum] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [msg, setMsg] = useState("");

  async function lookup(e: React.FormEvent) {
    e.preventDefault();
    setMsg(""); setOrder(null);
    const o = await getOrder(num, phone);
    if (!o) setMsg("We could not find that order. Check the Order ID and phone number.");
    else setOrder(o);
  }

  const idx = order ? stepIndex(order.status) : -1;

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-2xl">Track Your Order</h1>
      <p className="mt-1 text-sm text-slate-600">No login needed. Use your Order ID and phone number.</p>

      <form onSubmit={lookup} className="mt-6 space-y-3">
        <input required value={num} onChange={(e) => setNum(e.target.value)} placeholder="Order ID (e.g. GH-2048)" className="touch-48 w-full rounded-control border border-line px-3 outline-none focus:border-cobalt" />
        <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number" className="touch-48 w-full rounded-control border border-line px-3 outline-none focus:border-cobalt" />
        <button className="btn-apple-tactile touch-48 w-full rounded-control bg-cobalt font-semibold text-white">Track Order</button>
      </form>

      {msg && <p className="mt-4 text-sm text-red-600">{msg}</p>}

      {order && (
        <div className="mt-8">
          <p className="text-sm">Order <span className="font-semibold">#{order.order_number}</span></p>
          {order.status === "pending_payment" && <p className="mt-2 text-sm text-slate-600">Waiting for payment approval.</p>}
          {order.status === "failed" && <p className="mt-2 text-sm text-red-600">Payment failed.</p>}
          <ol className="mt-4 space-y-4">
            {steps.map((s, i) => (
              <li key={s.label} className="flex items-center gap-3">
                <span className={`flex h-7 w-7 items-center justify-center rounded-full text-white ${i <= idx ? "bg-wa" : "bg-slate-300"}`}>
                  {i <= idx ? <Check size={16} /> : i + 1}
                </span>
                <span className={`text-sm ${i <= idx ? "font-semibold" : "text-slate-500"}`}>{s.label}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </main>
  );
}