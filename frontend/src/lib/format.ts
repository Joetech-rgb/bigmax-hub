export function formatGHS(amount: number | string): string {
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  return `GHS ${n.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}