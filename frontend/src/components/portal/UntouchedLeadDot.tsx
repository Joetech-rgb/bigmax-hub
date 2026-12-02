export default function UntouchedLeadDot() {
  return (
    <span className="relative inline-flex h-2.5 w-2.5" title="Untouched lead">
      <span className="animate-untouched-lead absolute inset-0 rounded-full bg-red-500" />
      <span className="relative h-2.5 w-2.5 rounded-full bg-red-500" />
    </span>
  );
}