"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LayoutDashboard, Package, Receipt } from "lucide-react";
import Sidebar from "./Sidebar";
import { getToken, logout } from "@/lib/reseller";

const links = [
  { label: "Dashboard", href: "/reseller", icon: <LayoutDashboard size={16} /> },
  { label: "Price Catalogue", href: "/reseller/products", icon: <Package size={16} /> },
  { label: "Referred Orders", href: "/reseller/orders", icon: <Receipt size={16} /> },
];

export default function ResellerShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!getToken()) router.replace("/reseller/login");
    else setReady(true);
  }, [router]);

  if (!ready) return null;

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <Sidebar title="PARTNER" links={links} onSignOut={() => { logout(); router.replace("/reseller/login"); }} />
      <div className="flex-1 p-4 md:p-8">{children}</div>
    </div>
  );
}