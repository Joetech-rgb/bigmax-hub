import type { Product } from "./products";

const API = process.env.NEXT_PUBLIC_API_URL || "/api";

function qs(p: { cat?: string; q?: string }) {
  const s = new URLSearchParams();
  if (p.cat) s.set("cat", p.cat);
  if (p.q) s.set("q", p.q);
  return s.toString();
}

// Throws when the API cannot be reached, so the page can show a real error.
export async function fetchProductsStrict(p: { cat?: string; q?: string } = {}): Promise<Product[]> {
  const res = await fetch(`${API}/products/?${qs(p)}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Product server answered ${res.status}`);
  return res.json();
}

// For admin dropdowns: never throws.
export async function fetchProducts(p: { cat?: string; q?: string } = {}): Promise<Product[]> {
  try { return await fetchProductsStrict(p); } catch { return []; }
}

export async function fetchProduct(slug: string): Promise<Product | null> {
  try {
    const res = await fetch(`${API}/products/${slug}/`, { cache: "no-store" });
    return res.ok ? res.json() : null;
  } catch { return null; }
}

export async function fetchCampaign(code: string): Promise<{ code: string; product: Product | null } | null> {
  try {
    const res = await fetch(`${API}/campaigns/${encodeURIComponent(code)}/`, { cache: "no-store" });
    return res.ok ? res.json() : null;
  } catch { return null; }
}

export function trackClick(code: string) {
  fetch(`${API}/campaigns/${encodeURIComponent(code)}/click/`, { method: "POST" }).catch(() => {});
}