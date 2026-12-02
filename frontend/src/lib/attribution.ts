import Cookies from "js-cookie";

const DAYS = 30;

export function captureAttribution(v?: string | null, ref?: string | null) {
  if (v) Cookies.set("bm_v", v, { expires: DAYS, sameSite: "lax" });
  if (ref) Cookies.set("bm_ref", ref, { expires: DAYS, sameSite: "lax" });
}

export function getAttribution() {
  return { v: Cookies.get("bm_v") ?? null, ref: Cookies.get("bm_ref") ?? null };
}