"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { captureAttribution } from "@/lib/attribution";

export default function AttributionCapture() {
  const sp = useSearchParams();
  useEffect(() => {
    captureAttribution(sp.get("v"), sp.get("ref"));
  }, [sp]);
  return null;
}