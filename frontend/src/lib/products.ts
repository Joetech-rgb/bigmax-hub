// TEMPORARY sample data. Phase 2 replaces this with the Django API.
export type Product = {
  slug: string; name: string; price: number; cat: string; condition: string;
  cpu: string; ram: string; ssd: string; battery: string; display: string; image?: string | null; rating?: number; rating_count?: number; cats?: string[]; cats?: string[]; original_price?: number | null; promo_badge?: string | null; in_stock?: boolean; images?: string[]; variants?: { storage?: string[]; colors?: { name: string; hex: string }[] };
};

export const products: Product[] = [
  { slug: "hp-elitebook-840-g8", name: "HP EliteBook 840 G8 Core i7", price: 7500, cat: "laptops", condition: "UK Used Grade A", cpu: "Core i7 11th Gen", ram: "16GB DDR4", ssd: "512GB NVMe", battery: "Excellent", display: "14-inch FHD" },
  { slug: "macbook-air-m2", name: "MacBook Air M2", price: 8200, cat: "laptops", condition: "Brand New", cpu: "Apple M2", ram: "8GB", ssd: "256GB SSD", battery: "Excellent", display: "13.6-inch Retina" },
  { slug: "dell-xps-13", name: "Dell XPS 13", price: 7100, cat: "laptops", condition: "UK Used Grade A", cpu: "Core i7 10th Gen", ram: "16GB", ssd: "512GB SSD", battery: "Very Good", display: "13.4-inch FHD" },
  { slug: "lenovo-thinkpad-x1", name: "Lenovo ThinkPad X1 Carbon", price: 6900, cat: "laptops", condition: "UK Used Grade A", cpu: "Core i5 10th Gen", ram: "16GB", ssd: "512GB SSD", battery: "Very Good", display: "14-inch FHD" },
];

export const bySlug = (s: string) => products.find((p) => p.slug === s);

// Video code -> featured product (temporary mapping)
export const videoProduct: Record<string, string> = { "14": "hp-elitebook-840-g8", "15": "macbook-air-m2", "16": "dell-xps-13", "17": "lenovo-thinkpad-x1" };