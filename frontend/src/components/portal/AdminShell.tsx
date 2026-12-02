"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BarChart3, LayoutDashboard, Megaphone, Menu, Package, Settings, ShoppingCart, Tag, UserCheck, Users, X } from "lucide-react";
import { getStaffToken, staffLogout, staffRole } from "@/lib/admin";

const ALL = [
  { label: "Overview", href: "/admin", roles: ["owner", "sales_agent"], Icon: LayoutDashboard },
  { label: "Campaigns", href: "/admin/campaigns", roles: ["owner", "sales_agent"], Icon: Megaphone },
  { label: "Promotions", href: "/admin/promotions", roles: ["owner", "sales_agent"], Icon: Tag },
  { label: "Leads & CRM", href: "/admin/leads", roles: ["owner", "sales_agent"], Icon: Users },
  { label: "Orders", href: "/admin/orders", roles: ["owner", "sales_agent", "inventory_manager"], Icon: ShoppingCart },
  { label: "Products", href: "/admin/products", roles: ["owner", "inventory_manager"], Icon: Package },
  { label: "Resellers", href: "/admin/resellers", roles: ["owner"], Icon: UserCheck },
  { label: "Reports", href: "/admin/reports", roles: ["owner", "sales_agent"], Icon: BarChart3 },
  { label: "Settings", href: "/admin/settings", roles: ["owner"], Icon: Settings },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [role, setRole] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);

  useEffect(() => {
    const r = staffRole();
    if (!getStaffToken() || !r) { staffLogout(); router.replace("/admin/login"); return; }
    if (r === "inventory_manager" && path === "/admin") { router.replace("/admin/products"); return; }
    setRole(r);
  }, [router, path]);

  useEffect(() => { setDrawer(false); }, [path]);

  if (!role) return null;
  const links = ALL.filter((l) => l.roles.includes(role));
  const signOut = () => { staffLogout(); router.replace("/admin/login"); };

  const items = links.map(({ label, href, Icon }) => (
    <Link key={href} href={href} className={`btn-apple-tactile flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium ${path === href ? "bg-white/15 text-white" : "text-white/70 hover:bg-white/10"}`}>
      <Icon size={16} className="shrink-0" /> {label}
    </Link>
  ));

  return (
    <div className="flex min-h-screen w-full overflow-x-clip">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col overflow-y-auto bg-neutral-950 p-4 text-white md:flex">
        <p className="px-3 py-3 font-heading text-lg font-bold">BIGMAX <span className="text-gold">ADMIN</span></p>
        <nav className="mt-2 flex flex-col gap-1">{items}</nav>
        <button onClick={signOut} className="mt-auto rounded-lg px-3 py-2.5 text-left text-sm text-white/70 hover:bg-white/10">Sign out</button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between bg-neutral-950 px-4 py-3 text-white md:hidden">
          <p className="font-heading font-bold">BIGMAX <span className="text-gold">ADMIN</span></p>
          <button onClick={() => setDrawer(true)} aria-label="Open menu" className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-white/10"><Menu size={22} /></button>
        </header>
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      {drawer && (
        <div className="fixed inset-0 z-50 bg-black/50 md:hidden" onClick={() => setDrawer(false)}>
          <aside onClick={(e) => e.stopPropagation()} className="animate-drawer-left flex h-full w-72 max-w-[85vw] flex-col overflow-y-auto bg-neutral-950 p-4 text-white">
            <div className="flex items-center justify-between px-3 py-2">
              <p className="font-heading font-bold">BIGMAX <span className="text-gold">ADMIN</span></p>
              <button onClick={() => setDrawer(false)} aria-label="Close menu"><X size={20} /></button>
            </div>
            <nav className="mt-3 flex flex-col gap-1">{items}</nav>
            <button onClick={signOut} className="mt-auto rounded-lg px-3 py-3 text-left text-sm text-white/70 hover:bg-white/10">Sign out</button>
          </aside>
        </div>
      )}
    </div>
  );
}