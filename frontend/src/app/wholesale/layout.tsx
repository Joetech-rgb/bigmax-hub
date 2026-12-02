import { Suspense } from "react";
import LeadCaptureModal from "@/components/shared/LeadCaptureModal";
import AttributionCapture from "@/components/shared/AttributionCapture";

export default function WholesaleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#F3F4F6] pb-36">
      <Suspense fallback={null}><AttributionCapture /></Suspense>
      <div className="mx-auto max-w-2xl">{children}</div>
      <LeadCaptureModal />
    </div>
  );
}