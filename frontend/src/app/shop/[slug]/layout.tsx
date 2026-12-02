import { Suspense } from "react";
import CartDrawer from "@/components/shared/CartDrawer";
import LeadCaptureModal from "@/components/shared/LeadCaptureModal";
import AttributionCapture from "@/components/shared/AttributionCapture";

export default function ProductLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white pb-28">
      <Suspense fallback={null}><AttributionCapture /></Suspense>
      <div className="mx-auto max-w-2xl">{children}</div>
      <CartDrawer />
      <LeadCaptureModal />
    </div>
  );
}