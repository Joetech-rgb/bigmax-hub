"use client";

import type { PayMethod } from "@/lib/api";

const methods: { id: PayMethod; label: string; hint: string }[] = [
  { id: "mtn", label: "MTN MoMo", hint: "Approve on your phone" },
  { id: "telecel", label: "Telecel Cash", hint: "Approve on your phone" },
  { id: "at", label: "AT Money", hint: "Approve on your phone" },
  { id: "card", label: "Debit / Credit Card", hint: "Secure card payment" },
];

export default function PaymentMethodSelector({ value, onChange }: { value: PayMethod; onChange: (m: PayMethod) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {methods.map((m) => (
        <button
          key={m.id}
          type="button"
          onClick={() => onChange(m.id)}
          className={`btn-apple-tactile touch-48 rounded-control border p-3 text-left ${value === m.id ? "border-cobalt bg-cobalt/5" : "border-line"}`}
        >
          <span className="block text-sm font-semibold">{m.label}</span>
          <span className="block text-xs text-slate-500">{m.hint}</span>
        </button>
      ))}
    </div>
  );
}