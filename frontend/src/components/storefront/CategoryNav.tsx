import Link from "next/link";
import { HelpCircle } from "lucide-react";
import WhatsAppButton from "@/components/shared/WhatsAppButton";

const links = [
  { label: "Home", href: "/" },
  { label: "Laptops", href: "/shop?cat=laptops" },
  { label: "Phones", href: "/shop?cat=phones" },
  { label: "Accessories", href: "/shop?cat=accessories" },
  { label: "Deals", href: "/shop?deals=1" },
  { label: "Wholesale", href: "/apply-reseller" },
];

export default function CategoryNav() {
  return (
    <nav className="bg-sky">
      <div className="mx-auto flex h-11 max-w-[1200px] items-center justify-between px-4 text-sm font-medium text-navy">
        <ul className="flex gap-6 overflow-x-auto whitespace-nowrap">
          {links.map((l) => (
            <li key={l.label}><Link href={l.href} className="hover:underline">{l.label}</Link></li>
          ))}
        </ul>
        <WhatsAppButton className="hidden items-center gap-1.5 md:flex">
          <HelpCircle size={16} /> Help &amp; Support
        </WhatsAppButton>
      </div>
    </nav>
  );
}