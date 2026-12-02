export type LeadDetail = { interest?: "Retail" | "Wholesale" | "Reseller"; product?: string };

export function openLead(detail: LeadDetail = {}) {
  window.dispatchEvent(new CustomEvent("open-lead", { detail }));
}