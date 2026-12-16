import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import productsSeed from "@/data/products.json";
import categoriesSeed from "@/data/categories.json";
import reviewsSeed from "@/data/reviews.json";
import type { Category, Product, Review } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useCartStore } from "@/stores/use-cart-store";
import { useWishlistStore } from "@/stores/use-wishlist-store";
import { BestsellersGrid } from "@/modules/catalog/bestsellers-grid";
import { CategoriesCarousel } from "@/modules/catalog/categories-carousel";
import { HeroSection } from "@/modules/catalog/hero-section";
import { ProductCard } from "@/modules/catalog/product-card";
import { ProductDetailsTabs } from "@/modules/catalog/product-details-tabs";
import { ProductSliderSection } from "@/modules/catalog/product-slider-section";
import { RelatedProducts } from "@/modules/catalog/related-products";
import { ShopCatalogView } from "@/modules/catalog/shop-catalog-view";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/shop",
  useSearchParams: () => new URLSearchParams(),
}));

describe("Responsive Task 2: Home, ProductCard & Catalog discovery", () => {
  const products = productsSeed as Product[];
  const categories = categoriesSeed as Category[];

  beforeEach(() => {
    window.localStorage.clear();
    useLocaleStore.setState({ locale: "en", dir: "ltr" });
    useCartStore.setState({ items: [], subtotal: 0, activeUserId: null, hydrated: true });
    useWishlistStore.setState({ productIds: [], products: [], activeUserId: null, hydrated: true });
  });

  it("renders ProductCard with a single Quick Add CTA inside .uneed-hover-cta overlay", () => {
    const product = products[0];
    const { container } = render(<ProductCard product={product} />);

    const addButtons = screen.getAllByRole("button", { name: /Add to Cart/i });
    expect(addButtons).toHaveLength(1);

    const ctaWrap = container.querySelector(".uneed-hover-cta");
    expect(ctaWrap).toBeInTheDocument();
    expect(ctaWrap).toContainElement(addButtons[0]);
  });

  it("uses 2-column mobile grids across Bestsellers, ProductSliderSection, RelatedProducts, and ShopCatalogView", () => {
    const { container: bestContainer } = render(
      <BestsellersGrid products={products.slice(0, 4)} />
    );
    expect(bestContainer.querySelector(".grid-cols-2")).toBeInTheDocument();

    const { container: sliderContainer } = render(
      <ProductSliderSection
        titleKey="winterTitle"
        products={products.slice(0, 4)}
        viewAllHref="/shop"
      />
    );
    expect(sliderContainer.querySelector(".grid-cols-2")).toBeInTheDocument();

    const { container: relatedContainer } = render(
      <RelatedProducts products={products.slice(0, 4)} />
    );
    expect(relatedContainer.querySelector(".grid-cols-2")).toBeInTheDocument();

    const { container: shopContainer } = render(
      <ShopCatalogView initialProducts={products} categories={categories} />
    );
    expect(shopContainer.querySelector(".grid-cols-2.xl\\:grid-cols-3")).toBeInTheDocument();
  });

  it("renders CategoriesCarousel in a 2-col mobile, 4-col tablet, and 8-col desktop grid", () => {
    const { container } = render(<CategoriesCarousel categories={categories} />);
    const grid = container.querySelector(".grid-cols-2");
    expect(grid).toBeInTheDocument();
    expect(grid).toHaveClass("sm:grid-cols-4", "lg:grid-cols-8");
  });

  it("renders HeroSection previous/next buttons cleanly inside the slide index bar", () => {
    render(<HeroSection />);
    const prevBtn = screen.getByRole("button", { name: /Previous/i });
    const nextBtn = screen.getByRole("button", { name: /Next/i });
    expect(prevBtn).toHaveClass("size-8", "rounded-full");
    expect(nextBtn).toHaveClass("size-8", "rounded-full");
  });

  it("opens ShopCatalogView mobile filter drawer and uses a responsive sort trigger", () => {
    render(<ShopCatalogView initialProducts={products} categories={categories} />);

    const sortTrigger = screen.getByRole("combobox", { name: /Sort/i });
    expect(sortTrigger).toHaveClass("w-full", "sm:w-48");

    const filtersBtn = screen.getByRole("button", { name: /^Filters$/i });
    fireEvent.click(filtersBtn);
    const drawer = screen.getByRole("dialog");
    expect(within(drawer).getByText(/Categories/i)).toBeInTheDocument();
  });

  it("keeps ProductDetailsTabs tablist single-row horizontally scrollable with flex-none triggers", () => {
    const product = products[0];
    const reviews = (reviewsSeed as Review[]).filter((r) => r.productId === product.id);
    render(<ProductDetailsTabs product={product} initialReviews={reviews} />);

    const tablist = screen.getByRole("tablist");
    expect(tablist).toHaveClass("overflow-x-auto", "flex-nowrap");
    const tabs = within(tablist).getAllByRole("tab");
    for (const tab of tabs) {
      expect(tab).toHaveClass("flex-none", "shrink-0", "whitespace-nowrap");
    }
  });
});
