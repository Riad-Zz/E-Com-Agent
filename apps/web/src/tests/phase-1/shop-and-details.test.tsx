import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import productsSeed from "@/data/products.json";
import categoriesSeed from "@/data/categories.json";
import reviewsSeed from "@/data/reviews.json";
import type { Category, Product, Review } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useCartStore } from "@/stores/use-cart-store";
import { useWishlistStore } from "@/stores/use-wishlist-store";
import { ShopCatalogView } from "@/modules/catalog/shop-catalog-view";
import { ProductGallery } from "@/modules/catalog/product-gallery";
import { ProductPurchasePanel } from "@/modules/catalog/product-purchase-panel";
import { ProductDetailsTabs } from "@/modules/catalog/product-details-tabs";
import { AppProviders } from "@/components/providers/app-providers";

const replaceMock = vi.fn();
let currentSearch = "";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: replaceMock,
  }),
  usePathname: () => "/shop",
  useSearchParams: () => new URLSearchParams(currentSearch),
}));

describe("UNeed Task 9: Shop Catalog (/shop) & Product Details (/products/[slug])", () => {
  beforeEach(() => {
    window.localStorage.clear();
    replaceMock.mockReset();
    currentSearch = "";
    useLocaleStore.setState({ locale: "en", dir: "ltr" });
    useCartStore.setState({
      items: [],
      subtotal: 0,
      activeUserId: null,
      hydrated: true,
    });
    useWishlistStore.setState({
      productIds: [],
      products: [],
      activeUserId: null,
      hydrated: true,
    });
  });

  it("filters catalog by search, category, and shows Empty state with reset button (FR05)", async () => {
    const products = productsSeed as Product[];
    const categories = categoriesSeed as Category[];

    render(
      <ShopCatalogView
        initialProducts={products}
        categories={categories}
      />
    );

    expect(
      screen.getByText("Girls Pink Moana Printed Dress")
    ).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(
      /Search by product or brand/i
    );
    fireEvent.change(searchInput, { target: { value: "Moana" } });

    await waitFor(() => {
      expect(
        screen.getByText("Girls Pink Moana Printed Dress")
      ).toBeInTheDocument();
      expect(
        screen.queryByText("Casual Blue Jeans")
      ).not.toBeInTheDocument();
    });

    fireEvent.change(searchInput, { target: { value: "NonExistentItemXYZ" } });

    await waitFor(() => {
      expect(
        screen.getByText(/No products match your filters/i)
      ).toBeInTheDocument();
    });

    const resetButtons = screen.getAllByRole("button", {
      name: /Reset Filters/i,
    });
    fireEvent.click(resetButtons[resetButtons.length - 1]);

    await waitFor(() => {
      expect(screen.getByText("Casual Blue Jeans")).toBeInTheDocument();
    });
  });

  it("computes per-(color, size) variant stock, caps quantity, switches tabs, and submits a review (FR06)", async () => {
    const products = productsSeed as Product[];
    const moana = products.find((p) => p.id === "prod-07")!;
    const moanaReviews = (reviewsSeed as Review[]).filter(
      (r) => r.productId === moana.id
    );

    render(
      <div>
        <ProductGallery images={moana.images} title={moana.name.en} />
        <ProductPurchasePanel product={moana} />
        <ProductDetailsTabs product={moana} initialReviews={moanaReviews} />
      </div>
    );

    // Select Blue + L -> out-of-stock variant (stock 0)
    fireEvent.click(screen.getByRole("button", { name: /Blue/i }));
    fireEvent.click(screen.getByRole("button", { name: /^L$/i }));

    await waitFor(() => {
      expect(
        screen.getByText(
          /This color and size combination is currently out of stock/i
        )
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /Add to Cart/i })
      ).toBeDisabled();
    });

    // Select Green + XL -> stock 3, verify qty cap at 3 and Add to Cart
    fireEvent.click(screen.getByRole("button", { name: /Green/i }));
    fireEvent.click(screen.getByRole("button", { name: /^XL$/i }));

    await waitFor(() => {
      expect(screen.getByText(/Only 3 left in stock/i)).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /Add to Cart/i })
      ).toBeEnabled();
    });

    const incrementBtn = screen.getByRole("button", {
      name: /Increase quantity/i,
    });
    fireEvent.click(incrementBtn); // 2
    fireEvent.click(incrementBtn); // 3
    fireEvent.click(incrementBtn); // still capped at 3

    fireEvent.click(screen.getByRole("button", { name: /Add to Cart/i }));

    await waitFor(() => {
      const items = useCartStore.getState().items;
      expect(items).toHaveLength(1);
      expect(items[0].variantId).toBe("v-07-gr-xl");
      expect(items[0].quantity).toBe(3);
    });

    // Tabs: Additional Information & Reviews + Review Submission
    fireEvent.click(
      screen.getByRole("tab", { name: /Additional Information/i })
    );
    await waitFor(() => {
      expect(
        screen.getByText(/100% cotton inner lining/i)
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("tab", { name: /Reviews/i }));
    fireEvent.change(screen.getByLabelText(/^Name$/i), {
      target: { value: "Lama Al-Otaibi" },
    });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "lama@uneed.sa" },
    });
    fireEvent.change(screen.getByLabelText(/Review Headline/i), {
      target: { value: "Lovely fabric" },
    });
    fireEvent.change(screen.getByLabelText(/Your Review/i), {
      target: { value: "Great Eid gift, true to size." },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Submit$/i }));

    await waitFor(() => {
      expect(screen.getByText("Lovely fabric")).toBeInTheDocument();
      expect(
        screen.getByText("Great Eid gift, true to size.")
      ).toBeInTheDocument();
    });
  });

  it("supports Mega Menu ?sub= & Deals ?deals=true URL params and AppProviders English SSR parity", async () => {
    currentSearch = "category=men&sub=casual-shirts";
    const { rerender } = render(
      <ShopCatalogView
        initialProducts={productsSeed as Product[]}
        categories={categoriesSeed as Category[]}
      />
    );
    await waitFor(() => {
      expect(screen.getByText("Casual Blue Jeans")).toBeInTheDocument();
      expect(
        screen.queryByText("Polo Collar T-Shirt")
      ).not.toBeInTheDocument();
    });

    currentSearch = "deals=true";
    rerender(
      <ShopCatalogView
        initialProducts={productsSeed as Product[]}
        categories={categoriesSeed as Category[]}
      />
    );
    await waitFor(() => {
      expect(
        screen.getByText("Women Textured Handheld Bag")
      ).toBeInTheDocument();
      expect(screen.queryByText("Casual Blue Jeans")).not.toBeInTheDocument();
    });

    useLocaleStore.setState({ locale: "ar", dir: "rtl" });
    function LocaleProbe() {
      const locale = useLocaleStore((s) => s.locale);
      return <span data-testid="probe-locale">{locale}</span>;
    }
    render(
      <AppProviders initialLocale="en" initialDir="ltr">
        <LocaleProbe />
      </AppProviders>
    );
    await waitFor(() => {
      expect(screen.getByTestId("probe-locale").textContent).toBe("en");
    });
  });
});
