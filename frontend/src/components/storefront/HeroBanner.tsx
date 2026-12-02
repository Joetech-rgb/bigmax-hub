import Link from "next/link";

export default function HeroBanner() {
  return (
    <section className="bg-studio">
      <div className="mx-auto grid min-h-[360px] max-w-[1200px] items-center gap-6 px-4 md:min-h-[420px] md:grid-cols-2">
        <div className="py-10">
          <h1 className="text-4xl leading-tight md:text-5xl">
            <span className="block text-gold">Best Laptops</span>
            <span className="block text-navy">Online Shop</span>
            <span className="block text-navy">in Ghana</span>
          </h1>
          <p className="mt-3 text-sm text-slate-600">Same-Day Delivery in Accra  6-Month Warranty  Pay with MoMo</p>
          <Link href="/shop" className="btn-apple-tactile touch-48 mt-6 inline-flex items-center rounded-control bg-navy px-8 font-semibold text-white">
            Shop Now
          </Link>
        </div>
        <div className="card-media-zoom flex h-64 items-center justify-center rounded-card bg-white/50 text-sm text-slate-500 md:h-80">
          Laptop hero photo
        </div>
      </div>
    </section>
  );
}