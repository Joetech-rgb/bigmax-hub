import Link from "next/link";

export default function SpecialSale() {
  return (
    <section className="bg-sky/50">
      <div className="mx-auto grid max-w-[1200px] items-center gap-6 px-4 py-12 md:grid-cols-2">
        <div className="card-media-zoom flex h-60 items-center justify-center rounded-card bg-white/60 text-sm text-slate-500">
          Deal laptop photo
        </div>
        <div className="rounded-card bg-white p-8 text-center">
          <p className="text-sm font-semibold tracking-[0.35em] text-navy">SPECIAL SALE</p>
          <p className="price mt-3 text-6xl text-gold">10%</p>
          <p className="mt-1 text-sm text-slate-600">off selected laptops this week</p>
          <Link href="/shop?deals=1" className="btn-apple-tactile touch-48 mt-5 inline-flex items-center rounded-control bg-navy px-8 font-semibold text-white">
            View Deals
          </Link>
        </div>
      </div>
    </section>
  );
}