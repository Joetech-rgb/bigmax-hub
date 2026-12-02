import Link from "next/link";

const promos = [
  { label: "LAPTOPS & ULTRABOOKS", offer: "Up to 15% Off", href: "/shop?cat=laptops" },
  { label: "HOT ACCESSORIES", offer: "Up to 10% Off", href: "/shop?cat=accessories" },
  { label: "PHONES & TABLETS", offer: "Up to 5% Off", href: "/shop?cat=phones" },
];

export default function PromoStrip() {
  return (
    <section className="mx-auto max-w-[1200px] px-4 py-10">
      <h2 className="mb-5 text-xl">Featured Deals</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {promos.map((p) => (
          <Link key={p.label} href={p.href} className="card-apple-lift relative flex h-44 overflow-hidden rounded-card bg-navy p-5 text-white">
            <div className="z-10 flex flex-col justify-center">
              <span className="text-[10px] tracking-widest text-white/60">{p.label}</span>
              <span className="mt-1 text-xl font-semibold">{p.offer}</span>
              <span className="mt-3 inline-block w-fit border-b border-gold text-xs font-semibold tracking-wider text-gold"> SHOP NOW</span>
            </div>
            <div className="card-media-zoom absolute right-4 top-1/2 h-28 w-28 -translate-y-1/2 rounded-card bg-white/10" />
          </Link>
        ))}
      </div>
    </section>
  );
}