import { Suspense } from "react";
import UtilityBar from "@/components/storefront/UtilityBar";
import SearchHeader from "@/components/storefront/SearchHeader";
import CategoryNav from "@/components/storefront/CategoryNav";
import NewsletterFooter from "@/components/storefront/NewsletterFooter";
import CartDrawer from "@/components/shared/CartDrawer";
import LeadCaptureModal from "@/components/shared/LeadCaptureModal";
import AttributionCapture from "@/components/shared/AttributionCapture";

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white">
      <Suspense fallback={null}><AttributionCapture /></Suspense>
      <UtilityBar />
      <SearchHeader />
      <CategoryNav />
      {children}
      <NewsletterFooter />
      <CartDrawer />
      <LeadCaptureModal />
    </div>
  );
}