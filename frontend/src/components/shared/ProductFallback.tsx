import { Headphones, Laptop, Package, Plug, Smartphone, Watch, Wifi } from "lucide-react";

function pick(cat: string, name: string) {
  const s = `${cat} ${name}`.toLowerCase();
  if (/phone|iphone|samsung|galaxy|pixel|tecno|infinix/.test(s)) return Smartphone;
  if (/laptop|macbook|windows|thinkpad|elitebook|xps|pc/.test(s)) return Laptop;
  if (/watch/.test(s)) return Watch;
  if (/mifi|router|hotspot|wifi/.test(s)) return Wifi;
  if (/charger|cable|adapter|power/.test(s)) return Plug;
  if (/head|audio|earbud|airpod|speaker/.test(s)) return Headphones;
  return Package;
}

export default function ProductFallback({ name, cat = "", small = false }: { name: string; cat?: string; small?: boolean }) {
  const Icon = pick(cat, name);
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-center text-[#6B7280]">
      <Icon size={small ? 20 : 40} strokeWidth={1.5} />
      {!small && <span className="line-clamp-2 px-2 text-[11px] font-medium leading-4">{name}</span>}
    </div>
  );
}