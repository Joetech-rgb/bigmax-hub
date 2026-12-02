import { useEffect, useState } from "react";

export type CartItem = { key: string; slug: string; name: string; price: number; qty: number; variant?: string; image?: string };
const KEY = "bigmax_cart";

export function getCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    return raw.map((i: CartItem) => ({ ...i, key: i.key ?? i.slug }));
  } catch { return []; }
}

function save(items: CartItem[]) {
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {}
  window.dispatchEvent(new Event("cart-change"));
}

export function addToCart(item: Omit<CartItem, "qty" | "key">, qty = 1, openDrawer = true) {
  const key = item.slug + (item.variant ? "::" + item.variant : "");
  const items = getCart();
  const found = items.find((i) => i.key === key);
  if (found) found.qty += qty; else items.push({ ...item, key, qty });
  save(items);
  if (openDrawer) window.dispatchEvent(new Event("open-cart"));
}

export function setQty(key: string, qty: number) {
  save(getCart().map((i) => (i.key === key ? { ...i, qty } : i)).filter((i) => i.qty > 0));
}

export function removeItem(key: string) {
  save(getCart().filter((i) => i.key !== key));
}

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);
  useEffect(() => {
    const sync = () => setItems(getCart());
    sync();
    window.addEventListener("cart-change", sync);
    return () => window.removeEventListener("cart-change", sync);
  }, []);
  return items;
}