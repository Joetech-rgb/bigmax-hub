import Link from "next/link";
import { Play } from "lucide-react";

const videos = ["14", "15", "16", "17"];

export default function SocialVideoStrip() {
  return (
    <section className="mx-auto max-w-[1200px] px-4 pb-14">
      <h2 className="mb-5 text-xl">Previews From Social Media</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {videos.map((v) => (
          <Link key={v} href={`/v/${v}`} className="card-apple-lift group relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-card bg-navy">
            <span className="absolute left-3 top-3 text-xs text-white/60">Video {v}</span>
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/30 backdrop-blur-sm transition-transform duration-[180ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110">
              <Play size={20} className="fill-white text-white" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}