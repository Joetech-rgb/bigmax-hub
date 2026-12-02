import WhatsAppButton from "@/components/shared/WhatsAppButton";

export default function UtilityBar() {
  return (
    <div className="bg-navy text-white">
      <div className="mx-auto flex h-9 max-w-[1200px] items-center justify-between px-4 text-xs">
        <div className="hidden gap-3 md:flex">
          {["TT", "IG", "FB", "WA"].map((s) => (
            <span key={s} className="flex h-5 w-5 items-center justify-center rounded-full border border-white/30 text-[9px] font-semibold">{s}</span>
          ))}
        </div>
        <p className="mx-auto text-center">
          Same-Day Delivery in Accra  6-Month Warranty {" "}
          <a href="/shop" className="font-semibold text-gold underline-offset-2 hover:underline">SHOP NOW</a>
        </p>
        <div className="hidden items-center gap-3 md:flex">
          <span>EN</span>
          <span>GHS </span>
          <WhatsAppButton className="text-gold">WhatsApp</WhatsAppButton>
        </div>
      </div>
    </div>
  );
}