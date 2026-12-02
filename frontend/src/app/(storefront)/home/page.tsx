import HeroBanner from "@/components/storefront/HeroBanner";
import PromoStrip from "@/components/storefront/PromoStrip";
import CategoryGrid from "@/components/storefront/CategoryGrid";
import SpecialSale from "@/components/storefront/SpecialSale";
import BentoStory from "@/components/storefront/BentoStory";
import SocialVideoStrip from "@/components/storefront/SocialVideoStrip";

export default function Home() {
  return (
    <main>
      <HeroBanner />
      <PromoStrip />
      <CategoryGrid />
      <SpecialSale />
      <BentoStory />
      <SocialVideoStrip />
    </main>
  );
}