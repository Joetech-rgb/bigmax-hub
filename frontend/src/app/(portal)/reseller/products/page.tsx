"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ResellerShell from "@/components/portal/ResellerShell";
import StatusPill from "@/components/portal/StatusPill";
import { rget } from "@/lib/reseller";
import { formatGHS } from "@/lib/format";

type Row = { slug: string; name: string; retail: number; wholesale: number; commission: number; stock: string };

export default function ResellerProducts() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    rget<Row[]>("/reseller/products/").then(setRows).catch(() => router.replace("/reseller/login"));
    rget<{ code: string }>("/reseller/me/").then((m) => setCode(m.code)).catch(() => {});
  }, [router]);

  async function copy(slug: string) {
    const url = `${process.env.NEXT_PUBLIC_SITE_URL}/shop/${slug}?ref=${code}`;
    try { await navigator.clipboard.writeText(url); } catch {}
    setCopied(slug);
    setTimeout(() => setCopied(""), 1800);
  }

  return (
    <ResellerShell>
      <h1 className="text-2xl">Price Catalogue</h1>
      <p className="text-sm text-slate-600">Retail vs. your wholesale price, with your commission per unit sold through your link.</p>
      <div className="mt-5 overflow-x-auto rounded-card border border-line bg-white">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-canvas text-left text-xs text-slate-500">
            <tr><th className="p-3">Product</th><th className="p-3 text-right">Retail</th><th className="p-3 text-right">Wholesale</th><th className="p-3 text-right">Commission</th><th className="p-3">Stock</th><th className="p-3" /></tr>
          </thead>
          <tbody>
            {!rows && <tr><td className="p-3 text-slate-500" colSpan={6}>Loading</td></tr>}
            {rows?.map((r) => (
              <tr key={r.slug} className="border-t border-line">
                <td className="p-3 font-medium">{r.name}</td>
                <td className="p-3 text-right">{formatGHS(r.retail)}</td>
                <td className="p-3 text-right font-semibold">{formatGHS(r.wholesale)}</td>
                <td className="p-3 text-right text-wa">{formatGHS(r.commission)}</td>
                <td className="p-3"><StatusPill status={r.stock} /></td>
                <td className="p-3 text-right">
                  <button onClick={() => copy(r.slug)} className={`btn-apple-tactile rounded-control px-3 py-1.5 text-xs font-semibold text-white ${copied === r.slug ? "bg-wa" : "bg-cobalt"}`}>
                    {copied === r.slug ? "Copied!" : "Copy link"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ResellerShell>
  );
}