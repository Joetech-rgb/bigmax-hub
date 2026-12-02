import WhatsAppButton from "@/components/shared/WhatsAppButton";

const link = "text-white/60 transition-colors hover:text-amber-400";

export default function NewsletterFooter() {
  return (
    <footer className="bg-[#111111] text-white">
      <div className="mx-auto max-w-[1200px] px-4 py-14 text-center">
        <p className="text-[10px] font-semibold tracking-widest text-gold">SUBSCRIBE NOW TO GET A GIFT WITH YOUR FIRST ORDER</p>
        <h2 className="mt-3 text-2xl sm:text-3xl">Get an Exclusive 10% Off Your First Laptop</h2>
        <form action="#" className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:flex-row">
          <input type="email" aria-label="Email address" placeholder="Enter your email" className="h-12 w-full rounded-lg bg-white px-4 text-sm text-[#111111] outline-none placeholder:text-gray-500" />
          <button type="button" className="btn-apple-tactile h-12 w-full rounded-lg bg-gold px-6 text-sm font-semibold text-[#111111] sm:w-auto">Subscribe</button>
        </form>
      </div>

      <div className="mx-auto grid max-w-[1200px] grid-cols-2 gap-6 border-t border-white/10 px-4 py-10 text-sm md:grid-cols-4">
        <div>
          <p className="font-heading font-bold">BIGMAX HUB</p>
          <p className="mt-2 text-white/60">Laptops, computers and tech gadgets for Ghana.</p>
        </div>
        <div>
          <p className="font-semibold">Store</p>
          <ul className="mt-2 space-y-1.5">
            <li><a href="/shop?cat=laptops" className={link}>Laptops</a></li>
            <li><a href="/shop?cat=phones" className={link}>Phones</a></li>
            <li><a href="/shop?cat=accessories" className={link}>Accessories</a></li>
            <li><a href="/wholesale" className={link}>Wholesale &amp; Resellers</a></li>
            <li><a href="/privacy" className={link}>Privacy Policy</a></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold">Visit Us</p>
          <p className="mt-2 text-white/60">Accra &amp; Kumasi, Ghana</p>
          <p className="mt-1 text-white/60">{"Mon\u2013Sat: 9:00 AM \u2013 6:00 PM"}</p>
        </div>
        <div>
          <p className="font-semibold">Contact Us</p>
          <ul className="mt-2 space-y-1.5">
            <li><WhatsAppButton className={`${link} text-left`}>WhatsApp Business</WhatsAppButton></li>
            <li><a href="/track" className={link}>Track your order</a></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-white/60">
          <span>{"\u00A9 2026 BIGMAX Hub"}</span>
          <span className="flex flex-wrap items-center gap-2">
            We accept
            {["MTN MoMo", "Telecel Cash", "AT", "Card"].map((m) => (
              <span key={m} className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white">{m}</span>
            ))}
          </span>
        </div>
      </div>
    </footer>
  );
}