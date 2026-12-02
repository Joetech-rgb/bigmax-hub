"use client";

export default function ConfirmDialog({ open, title, body, confirmLabel = "Confirm", danger = false, onCancel, onConfirm }: {
  open: boolean; title: string; body: string; confirmLabel?: string; danger?: boolean; onCancel: () => void; onConfirm: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/45 sm:items-center sm:p-4" onClick={onCancel}>
      <div role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className="animate-apple-modal w-full max-w-sm rounded-t-2xl bg-white p-6 sm:rounded-2xl">
        <h3 className="text-lg">{title}</h3>
        <p className="mt-2 text-sm text-slate-600">{body}</p>
        <div className="mt-5 flex gap-3">
          <button onClick={onCancel} className="btn-apple-tactile h-11 flex-1 rounded-full border border-gray-200 text-sm font-semibold">Cancel</button>
          <button onClick={onConfirm} className={`btn-apple-tactile h-11 flex-1 rounded-full text-sm font-semibold text-white ${danger ? "bg-red-600" : "bg-[#111111]"}`}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}