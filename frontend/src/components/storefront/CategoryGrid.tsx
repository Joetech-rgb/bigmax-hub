import Link from "next/link";

const cats = [
  { label: "Laptops", href: "/shop?cat=laptops" },
  { label: "Desktops", href: "/shop?cat=desktops" },
  { label: "Phones & Tabs", href: "/shop?cat=phones" },
  { label: "Headphones", href: "/shop?cat=audio" },
  { label: "Accessories", href: "/shop?cat=accessories" },
  { label: "Gadgets", href: "/shop?cat=gadgets" },
];

export default function CategoryGrid() {
  return (
    <section className="mx-auto max-w-[1200px] px-4 pb-12">
      <h2 className="mb-5 text-xl">Top Products by Category</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {cats.map((c) => (
          <Link key={c.label} href={c.href} className="group block">
            <div className="flex aspect-square items-center justify-center rounded-card border border-transparent bg-studio text-xs text-slate-500 transition-[transform,border-color] duration-[180ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-0.5 group-hover:border-navy">
              photo
            </div>
            <p className="mt-2 text-center text-sm font-semibold">{c.label}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}