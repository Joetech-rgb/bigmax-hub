export default function AttributionPill({ code, platform = "TikTok" }: { code: string; platform?: string }) {
  return (
    <span className="animate-attribution-pill inline-flex items-center gap-1.5 rounded-full bg-gold px-3 py-1 text-xs font-semibold text-navy">
      From {platform}  Video {code}
    </span>
  );
}