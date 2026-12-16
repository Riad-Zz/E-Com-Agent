import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { HeroSection } from "@/modules/catalog/hero-section";
import { CategoriesCarousel } from "@/modules/catalog/categories-carousel";
import { BestsellersGrid } from "@/modules/catalog/bestsellers-grid";
import { DealsCountdown } from "@/modules/catalog/deals-countdown";
import productsSeed from "@/data/products.json";
import categoriesSeed from "@/data/categories.json";
import type { Category, Product } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useCartStore } from "@/stores/use-cart-store";
import { useWishlistStore } from "@/stores/use-wishlist-store";
import { TooltipProvider } from "@/components/ui/tooltip";

describe("UNeed Task 8: Landing Page Sections (Home.png Layout & FR03)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    useLocaleStore.setState({ locale: "en", dir: "ltr" });
    useCartStore.setState({ items: [], subtotal: 0, activeUserId: null, hydrated: true });
    useWishlistStore.setState({ productIds: [], products: [], activeUserId: null, hydrated: true });
  });

  it("renders Hero cutout image (/assets/editorial/hero-model.png) and Shop Now CTA", () => {
    render(<HeroSection />);
    const heroImg = screen.getByRole("img");
    expect(heroImg).toHaveAttribute("src", "/assets/editorial/hero-model.png");
    expect(screen.getByRole("link", { name: /Shop Now/i })).toHaveAttribute("href", "/shop");
  });

  it("links category cards to /shop?category=... and product cards to /products/[slug]", async () => {
    const categories = (categoriesSeed as Category[]).slice(0, 4);
    const featured = (productsSeed as Product[]).filter((p) => p.isFeatured).slice(0, 8);

    render(
      <TooltipProvider>
        <CategoriesCarousel categories={categories} />
        <BestsellersGrid products={featured} />
        <DealsCountdown targetIso="2026-12-31T23:59:59Z" />
      </TooltipProvider>
    );

    expect(screen.getByRole("link", { name: /^Men$/i })).toHaveAttribute(
      "href",
      "/shop?category=men"
    );

    const first = featured[0];
    expect(
      screen.getByRole("link", { name: first.name.en })
    ).toHaveAttribute("href", `/products/${first.slug}`);

    const addButtons = screen.getAllByRole("button", { name: /Add to Cart/i });
    fireEvent.click(addButtons[0]);
    await waitFor(() => {
      expect(useCartStore.getState().items.length).toBeGreaterThanOrEqual(1);
    });
  });
});
