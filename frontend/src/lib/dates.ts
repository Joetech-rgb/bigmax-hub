const M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const D = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const parts = (iso: string) => iso.split("-").map(Number);

export function fmtDate(iso: string) {
  const [y, m, d] = parts(iso);
  return `${String(d).padStart(2, "0")} ${M[m - 1]} ${y}`;
}
export function shortDate(iso: string) {
  const [, m, d] = parts(iso);
  return `${String(d).padStart(2, "0")} ${M[m - 1]}`;
}
export function weekday(iso: string) {
  const [y, m, d] = parts(iso);
  return D[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}
export function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function compactGHS(v: number) {
  return v >= 1000 ? `GHS ${+(v / 1000).toFixed(1)}k` : `GHS ${v}`;
}