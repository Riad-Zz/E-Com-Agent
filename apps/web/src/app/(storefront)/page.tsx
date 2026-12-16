import * as React from "react";
import { catalogRepository } from "@/repositories/catalog-repository";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import { HeroSection } from "@/modules/catalog/hero-section";
import { CategoriesCarousel } from "@/modules/catalog/categories-carousel";
import { BestsellersGrid } from "@/modules/catalog/bestsellers-grid";
import { DealsCountdown } from "@/modules/catalog/deals-countdown";
import { ProductSliderSection } from "@/modules/catalog/product-slider-section";
import { EditorialBanner } from "@/modules/catalog/editorial-banner";
import { TechBentoGrid } from "@/modules/catalog/tech-bento-grid";
import { TestimonialsStrip } from "@/modules/catalog/testimonials-strip";

export const dynamic = "force-dynamic";

export default async function StorefrontHomePage() {
  const [
    categories,
    allProducts,
    featuredProducts,
    dealProducts,
    winterProducts,
    electronicsProducts,
    appliancesProducts,
    storeConfig,
  ] = await Promise.all([
    catalogRepository.listCategories(),
    catalogRepository.listProducts(),
    catalogRepository.listProducts({ isFeatured: true }),
    catalogRepository.listProducts({ isDeal: true }),
    catalogRepository.listProducts({ categorySlug: "winter-wear" }),
    catalogRepository.listProducts({ categorySlug: "electronics-gadgets" }),
    catalogRepository.listProducts({ categorySlug: "home-appliances" }),
    catalogRepository.getStoreConfig(),
  ]);

  const productCounts = allProducts.reduce<Record<string, number>>((acc, p) => {
    acc[p.categoryId] = (acc[p.categoryId] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="flex flex-col">
      <HeroSection />
      <ScrollReveal>
        <CategoriesCarousel
          categories={categories}
          productCounts={productCounts}
        />
      </ScrollReveal>
      <ScrollReveal>
        <BestsellersGrid products={featuredProducts} />
      </ScrollReveal>
      <ScrollReveal>
        <DealsCountdown
          targetIso={storeConfig.dealBannerEndsAt}
          products={dealProducts}
        />
      </ScrollReveal>
      <ScrollReveal>
        <ProductSliderSection
          titleKey="winterTitle"
          products={winterProducts}
          viewAllHref="/shop?category=winter-wear"
          viewAllLabelKey="showAll"
          surface="white"
        />
      </ScrollReveal>
      <ScrollReveal className="bg-background py-6 sm:py-8">
        <EditorialBanner />
      </ScrollReveal>
      <ScrollReveal>
        <TechBentoGrid products={electronicsProducts} />
      </ScrollReveal>
      <ScrollReveal>
        <ProductSliderSection
          titleKey="appliancesTitle"
          products={appliancesProducts}
          viewAllHref="/shop?category=home-appliances"
          viewAllLabelKey="showAll"
          surface="subtle"
        />
      </ScrollReveal>
      <ScrollReveal>
        <TestimonialsStrip />
      </ScrollReveal>
    </div>
  );
}
