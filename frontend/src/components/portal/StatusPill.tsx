const map: Record<string, string> = {
  paid: "bg-green-100 text-green-700",
  delivered: "bg-green-100 text-green-700",
  pending: "bg-amber-100 text-amber-700",
  pending_payment: "bg-amber-100 text-amber-700",
  failed: "bg-red-100 text-red-700",
  packed: "bg-[#E5E7EB] text-[#111111]",
  out_for_delivery: "bg-[#E5E7EB] text-[#111111]",
  "In stock": "bg-green-100 text-green-700",
  "Low stock": "bg-amber-100 text-amber-700",
  "Out of stock": "bg-red-100 text-red-700",
};

export default function StatusPill({ status }: { status: string }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors duration-[160ms] ${map[status] ?? "bg-slate-100 text-slate-700"}`}>
      {status.replace(/_/g, " ")}
    </span>
  );
}