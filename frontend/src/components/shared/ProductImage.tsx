import ProductFallback from "./ProductFallback";

export default function ProductImage({ src, alt, cat = "", className = "" }: { src?: string | null; alt: string; cat?: string; className?: string }) {
  return (
    <div className={`flex items-center justify-center overflow-hidden bg-[#F3F4F6] ${className}`}>
      {src ? <img src={src} alt={alt} loading="lazy" className="h-full w-full object-contain" /> : <ProductFallback name={alt} cat={cat} />}
    </div>
  );
}