import { useEffect, useState } from "react";

const KEY = "bigmax_wish";

function read(): string[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}

export function toggleWish(slug: string) {
  const l = read();
  const n = l.includes(slug) ? l.filter((s) => s !== slug) : [...l, slug];
  try { localStorage.setItem(KEY, JSON.stringify(n)); } catch {}
  window.dispatchEvent(new Event("wish-change"));
}

export function useWishlist() {
  const [l, setL] = useState<string[]>([]);
  useEffect(() => {
    const s = () => setL(read());
    s();
    window.addEventListener("wish-change", s);
    return () => window.removeEventListener("wish-change", s);
  }, []);
  return l;
}