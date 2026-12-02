import type { CartItem } from "./cart";

const API = process.env.NEXT_PUBLIC_API_URL;
const MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== "false";

export type Quote = {
  lines: { key: string; price: number; qty: number }[];
  subtotal: number; discount: number; delivery: number; total: number;
  promo: { code: string; ok: boolean; message: string | null } | null;
};

export async function quoteCart(items: CartItem[], code: string, area: string): Promise<Quote> {
  if (MOCK) {
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    const delivery = area === "other" ? 60 : 0;
    return { lines: items.map((i) => ({ key: i.key, price: i.price, qty: i.qty })), subtotal, discount: 0, delivery, total: subtotal + delivery, promo: null };
  }
  const res = await fetch(`${API}/cart/quote/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items: items.map((i) => ({ slug: i.slug, qty: i.qty, variant: i.variant })), promo_code: code, area }),
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.detail || "Could not price your bag");
  return d;
}