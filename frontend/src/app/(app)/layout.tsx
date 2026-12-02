import { Suspense } from "react";
import TabBar from "@/components/app/TabBar";
import NewsletterFooter from "@/components/storefront/NewsletterFooter";
import CartDrawer from "@/components/shared/CartDrawer";
import LeadCaptureModal from "@/components/shared/LeadCaptureModal";
import AttributionCapture from "@/components/shared/AttributionCapture";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F3F4F6]">
      <Suspense fallback={null}><AttributionCapture /></Suspense>
      <TabBar />
      <div className="md:pl-60">
        <div className="mx-auto w-full max-w-6xl pb-10">{children}</div>
        <NewsletterFooter />
        <div className="h-16 bg-[#111111] md:hidden" />
      </div>
      <CartDrawer />
      <LeadCaptureModal />
    </div>
  );
}