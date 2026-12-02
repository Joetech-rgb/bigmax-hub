"use client";

import { openLead, type LeadDetail } from "@/lib/lead";

export default function WhatsAppButton({
  children, className = "", detail,
}: { children: React.ReactNode; className?: string; detail?: LeadDetail }) {
  return (
    <button type="button" onClick={() => openLead(detail)} className={`btn-apple-tactile ${className}`}>
      {children}
    </button>
  );
}