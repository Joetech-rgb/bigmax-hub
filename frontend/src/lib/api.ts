import { getAttribution } from "./attribution";
import type { CartItem } from "./cart";

const API = process.env.NEXT_PUBLIC_API_URL;
const MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== "false";
const KEY = "bigmax_orders";

export type OrderStatus = "pending_payment" | "paid" | "failed" | "packed" | "out_for_delivery" | "delivered";
export type PayMethod = "mtn" | "telecel" | "at" | "card";

export type Order = {
  order_number: string;
  status: OrderStatus;
  total: number;
  items: CartItem[];
  name: string;
  phone: string;
  address: string;
  method: PayMethod;
  source: string | null;
  ref: string | null; discount?: number; delivery?: number;
  created_at: number;
};

export type CheckoutInput = {
  name: string; phone: string; email?: string; address: string;
  method: PayMethod; items: CartItem[]; promo_code?: string; area?: string;
};

function readOrders(): Order[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}
function writeOrders(o: Order[]) {
  try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {}
}
const norm = (s: string) => s.replace(/\D/g, "").replace(/^233/, "0");

// Real API contract (built in Phase 2/3):
//   POST {API}/orders/checkout/        -> { order_number, status, authorization_url? }
//   GET  {API}/orders/{n}/status/?phone=... -> Order
// The server marks orders paid ONLY from the Paystack charge.success webhook.

export async function createOrder(input: CheckoutInput): Promise<Order> {
  const { v, ref } = getAttribution();
  if (MOCK) {
    const order: Order = {
      order_number: `GH-${Math.floor(2000 + Math.random() * 8000)}`,
      status: "pending_payment",
      total: input.items.reduce((s, i) => s + i.price * i.qty, 0),
      items: input.items, name: input.name, phone: input.phone, address: input.address,
      method: input.method, source: v, ref, created_at: Date.now(),
    };
    writeOrders([...readOrders(), order]);
    return order;
  }
  const res = await fetch(`${API}/orders/checkout/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...input, video: v, reseller_ref: ref }),
  });
  if (!res.ok) throw new Error("Could not start checkout");
  return res.json();
}

export async function getOrder(orderNumber: string, phone?: string): Promise<Order | null> {
  if (MOCK) {
    const all = readOrders();
    const o = all.find((x) => x.order_number.toLowerCase() === orderNumber.trim().toLowerCase());
    if (!o) return null;
    if (phone && norm(phone) !== norm(o.phone)) return null;
    // Mock: simulate the MoMo approval arriving after 5 seconds
    if (o.status === "pending_payment" && Date.now() - o.created_at > 5000) {
      o.status = "paid";
      writeOrders(all);
    }
    return o;
  }
  const q = phone ? `?phone=${encodeURIComponent(phone)}` : "";
  const res = await fetch(`${API}/orders/${encodeURIComponent(orderNumber)}/status/${q}`);
  if (!res.ok) return null;
  return res.json();
}

export async function submitResellerApplication(data: Record<string, string>) {
  if (MOCK) {
    try {
      const k = "bigmax_reseller_apps";
      const all = JSON.parse(localStorage.getItem(k) || "[]");
      localStorage.setItem(k, JSON.stringify([...all, { ...data, at: Date.now() }]));
    } catch {}
    return { ok: true };
  }
  const res = await fetch(`${API}/resellers/apply/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return { ok: res.ok };
}