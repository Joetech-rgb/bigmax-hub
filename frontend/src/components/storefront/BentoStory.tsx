import Link from "next/link";

export default function BentoStory() {
  return (
    <section className="mx-auto max-w-[1200px] px-4 py-12">
      <div className="grid gap-4 md:grid-cols-[1.4fr_1fr] md:grid-rows-2">
        <div className="card-apple-lift flex min-h-[340px] flex-col justify-end rounded-card bg-navy p-8 text-white md:row-span-2">
          <h3 className="text-2xl">Get to Know BigMax Hub</h3>
          <p className="mt-2 max-w-sm text-sm text-white/70">Genuine laptops and tech, tested and backed by a 6-Month Warranty.</p>
          <Link href="/shop" className="btn-apple-tactile touch-48 mt-5 inline-flex w-fit items-center rounded-control bg-studio px-6 text-sm font-semibold text-navy">
            Shop Now
          </Link>
        </div>
        <div className="card-apple-lift flex min-h-[160px] items-center rounded-card bg-navy p-8 text-white">
          <h3 className="text-xl">Ensure Best<br />Quality Products</h3>
        </div>
        <div className="card-apple-lift flex min-h-[160px] items-end rounded-card bg-navy/90 p-8 text-white">
          <h3 className="text-xl">Trustworthy<br />Shop by Our Clients</h3>
        </div>
      </div>
    </section>
  );
}