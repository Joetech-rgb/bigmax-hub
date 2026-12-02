"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavLink = { label: string; href: string; icon: React.ReactNode };

export default function Sidebar({ title, links, onSignOut }: { title: string; links: NavLink[]; onSignOut: () => void }) {
  const path = usePathname();
  return (
    <aside className="flex shrink-0 flex-col bg-navy text-white md:min-h-screen md:w-60">
      <div className="px-5 py-4 font-heading text-lg font-bold">BIGMAX <span className="text-gold">{title}</span></div>
      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:pb-0">
        {links.map((l) => {
          const active = path === l.href;
          return (
            <Link key={l.href} href={l.href} className={`btn-apple-tactile flex items-center gap-2 whitespace-nowrap rounded-control px-3 py-2.5 text-sm font-medium ${active ? "bg-white/15" : "text-white/70 hover:bg-white/10"}`}>
              {l.icon} {l.label}
            </Link>
          );
        })}
      </nav>
      <button onClick={onSignOut} className="m-3 rounded-control px-3 py-2.5 text-left text-sm text-white/70 hover:bg-white/10">Sign out</button>
    </aside>
  );
}