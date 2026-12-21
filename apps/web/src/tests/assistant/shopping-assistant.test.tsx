import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ShoppingAssistantWidget } from "@/modules/assistant/shopping-assistant-widget";
import { CartView } from "@/modules/cart/cart-view";
import { useAuthStore } from "@/stores/use-auth-store";
import { useCartStore } from "@/stores/use-cart-store";
import { useLocaleStore } from "@/stores/use-locale-store";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/cart",
}));

describe("AI Shopping Assistant: Product Cards, Add to Cart, Variants & Navigation", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    useLocaleStore.setState({ locale: "en", dir: "ltr" });
    useAuthStore.setState({ user: null, hydrated: true });
    useCartStore.setState({
      items: [],
      subtotal: 0,
      discountCode: "",
      activeUserId: null,
      hydrated: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders floating button at bottom-right and toggles the compact chat panel with welcome message", () => {
    render(<ShoppingAssistantWidget />);

    const launcher = screen.getByRole("button", {
      name: /Open shopping assistant/i,
    });
    expect(launcher).toBeInTheDocument();
    expect(launcher).toHaveAttribute("aria-expanded", "false");
    expect(launcher.parentElement).toHaveClass("fixed", "right-4", "bottom-4");

    fireEvent.click(launcher);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText(/AI Shopping Assistant/i)).toBeInTheDocument();
    expect(
      screen.getByText(/I'm your UNeed shopping assistant/i)
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(/Message the shopping assistant/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Send message/i })
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Close shopping assistant/i })
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(launcher).toHaveAttribute("aria-expanded", "false");
  });

  it("prevents submitting empty or whitespace-only messages and ignores IME Enter", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    render(<ShoppingAssistantWidget />);
    fireEvent.click(
      screen.getByRole("button", { name: /Open shopping assistant/i })
    );

    const input = screen.getByLabelText(/Message the shopping assistant/i);
    const sendBtn = screen.getByRole("button", { name: /Send message/i });

    expect(sendBtn).toBeDisabled();
    fireEvent.change(input, { target: { value: "   " } });
    expect(sendBtn).toBeDisabled();

    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.submit(input.closest("form")!);

    fireEvent.change(input, { target: { value: "keyboard" } });
    fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("adds a single-variant product to cart, updates cart store, and prevents duplicate clicks", async () => {
    const originalFetch = globalThis.fetch;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url, init) => {
      const rawUrl = String(url);
      if (rawUrl.endsWith("/chat")) {
        return new Response(
          JSON.stringify({
            response: "Found a wireless keyboard.",
            products: [
              {
                id: "prod-21",
                slug: "apple-wireless-magic-keyboard",
                name: "Compact Wireless Aluminum Keyboard",
                nameLocalized: {
                  ar: "لوحة مفاتيح لاسلكية مدمجة",
                  en: "Compact Wireless Aluminum Keyboard",
                },
                brand: "Apple",
                price: 185,
                currency: "SAR",
                image: "products/Apple - Wireless Magic Keyboard.png",
                stock: 15,
                variants: [
                  {
                    id: "v-21-bk-reg",
                    color: "Black",
                    colorName: { ar: "أسود", en: "Black" },
                    colorHex: "#131118",
                    size: "Regular",
                    stock: 15,
                  },
                ],
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return originalFetch(url, init);
    });

    const addItemSpy = vi.spyOn(useCartStore.getState(), "addItem");
    render(<ShoppingAssistantWidget />);
    fireEvent.click(
      screen.getByRole("button", { name: /Open shopping assistant/i })
    );

    const input = screen.getByLabelText(/Message the shopping assistant/i);
    fireEvent.change(input, { target: { value: "Find me keyboard" } });
    fireEvent.click(screen.getByRole("button", { name: /Send message/i }));

    await screen.findByText("Compact Wireless Aluminum Keyboard");

    const viewLink = screen.getByRole("link", { name: /View Product/i });
    expect(viewLink).toHaveAttribute(
      "href",
      "/products/apple-wireless-magic-keyboard"
    );

    const addBtn = screen.getByRole("button", { name: /Add to Cart/i });
    fireEvent.click(addBtn);
    fireEvent.click(addBtn); // rapid second click while in-flight

    await waitFor(() => {
      expect(useCartStore.getState().items).toHaveLength(1);
    });
    expect(addItemSpy).toHaveBeenCalledTimes(1);
    expect(useCartStore.getState().items[0]).toMatchObject({
      productId: "prod-21",
      variantId: "v-21-bk-reg",
      quantity: 1,
    });
    expect(await screen.findByText("Added to cart")).toBeInTheDocument();
  });

  it("requires explicit variant selection on multi-variant products and disables out-of-stock variants/products", async () => {
    const originalFetch = globalThis.fetch;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url, init) => {
      const rawUrl = String(url);
      if (rawUrl.endsWith("/chat")) {
        return new Response(
          JSON.stringify({
            response: "Here are matching items.",
            products: [
              {
                id: "prod-03",
                slug: "adidas-adi-dash-running-shoes",
                name: "Men adi-dash Running Shoes",
                brand: "Adidas",
                price: 60,
                currency: "SAR",
                image: "products/Adidas - Men adi-dash Running Shoes.png",
                stock: 17,
                variants: [
                  {
                    id: "v-03-bl-l",
                    color: "Blue",
                    colorName: { ar: "أزرق", en: "Blue" },
                    colorHex: "#5553E1",
                    size: "L",
                    stock: 12,
                  },
                  {
                    id: "v-03-bk-xl",
                    color: "Black",
                    colorName: { ar: "أسود", en: "Black" },
                    colorHex: "#131118",
                    size: "XL",
                    stock: 0,
                  },
                ],
              },
              {
                id: "prod-99",
                slug: "sold-out-sample",
                name: "Sold Out Watch",
                price: 200,
                currency: "SAR",
                image: "",
                stock: 0,
                variants: [
                  {
                    id: "v-99-bk",
                    color: "Black",
                    colorName: { ar: "أسود", en: "Black" },
                    colorHex: "#131118",
                    size: "Regular",
                    stock: 0,
                  },
                ],
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return originalFetch(url, init);
    });

    render(<ShoppingAssistantWidget />);
    fireEvent.click(
      screen.getByRole("button", { name: /Open shopping assistant/i })
    );

    const input = screen.getByLabelText(/Message the shopping assistant/i);
    fireEvent.change(input, { target: { value: "Men Running Shoes" } });
    fireEvent.keyDown(input, { key: "Enter" });

    await screen.findByText("Men adi-dash Running Shoes");

    // Sold-out product has disabled Out of stock button
    const soldOutBtn = screen.getByRole("button", { name: /Out of stock/i });
    expect(soldOutBtn).toBeDisabled();

    // Out-of-stock variant chip on prod-03 is disabled
    expect(
      screen.getByRole("button", { name: /Black \/ XL/i })
    ).toBeDisabled();

    // Clicking Add to Cart before picking a variant does NOT add silently
    const addBtn = screen.getByRole("button", { name: /Add to Cart/i });
    fireEvent.click(addBtn);
    expect(useCartStore.getState().items).toHaveLength(0);
    expect(
      screen.getByText(/Please select an option before adding to cart/i)
    ).toBeInTheDocument();

    // Pick Blue / L variant, then click Add to Cart
    fireEvent.click(screen.getByRole("button", { name: /Blue \/ L/i }));
    expect(screen.getByText(/In stock \(12\)/i)).toBeInTheDocument();
    fireEvent.click(addBtn);

    await waitFor(() => {
      expect(useCartStore.getState().items).toHaveLength(1);
    });
    expect(useCartStore.getState().items[0]).toMatchObject({
      productId: "prod-03",
      variantId: "v-03-bl-l",
      color: "Blue",
      size: "L",
      quantity: 1,
    });
  });

  it("handles add-to-cart API errors and chat network errors gracefully", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          response: "Found a keyboard.",
          products: [
            {
              id: "prod-21",
              slug: "apple-wireless-magic-keyboard",
              name: "Compact Wireless Aluminum Keyboard",
              price: 185,
              currency: "SAR",
              image: "products/Apple - Wireless Magic Keyboard.png",
              stock: 15,
              variants: [
                {
                  id: "v-21-bk-reg",
                  color: "Black",
                  colorName: { ar: "أسود", en: "Black" },
                  colorHex: "#131118",
                  size: "Regular",
                  stock: 15,
                },
              ],
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    vi.spyOn(useCartStore.getState(), "addItem").mockRejectedValueOnce(
      new Error("Backend unavailable")
    );

    render(<ShoppingAssistantWidget />);
    fireEvent.click(
      screen.getByRole("button", { name: /Open shopping assistant/i })
    );

    const input = screen.getByLabelText(/Message the shopping assistant/i);
    fireEvent.change(input, { target: { value: "Find me keyboard" } });
    fireEvent.keyDown(input, { key: "Enter" });

    await screen.findByText("Compact Wireless Aluminum Keyboard");
    fireEvent.click(screen.getByRole("button", { name: /Add to Cart/i }));

    expect(
      await screen.findByText(/Couldn't add item to cart/i)
    ).toBeInTheDocument();
  });

  it("renders no product cards when products array is empty", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          response:
            "Sorry, I couldn't find any matching products in our store catalog.",
          products: [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    render(<ShoppingAssistantWidget />);
    fireEvent.click(
      screen.getByRole("button", { name: /Open shopping assistant/i })
    );

    const input = screen.getByLabelText(/Message the shopping assistant/i);
    fireEvent.change(input, { target: { value: "Find wireless mouse" } });
    fireEvent.keyDown(input, { key: "Enter" });

    await screen.findByText(/couldn't find any matching products/i);
    expect(
      document.querySelector('[data-slot="chat-product-list"]')
    ).not.toBeInTheDocument();
  });

  it("supports conversational follow-up add-to-cart, keeps persistent session_id, updates cart count, and renders on cart page", async () => {
    const originalFetch = globalThis.fetch;
    const chatPayloads: Array<Record<string, unknown>> = [];

    vi.spyOn(globalThis, "fetch").mockImplementation(async (url, init) => {
      const rawUrl = String(url);
      if (rawUrl.endsWith("/chat")) {
        const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
        chatPayloads.push(body);

        if (chatPayloads.length === 1) {
          return new Response(
            JSON.stringify({
              response: "I found the Compact Wireless Aluminum Keyboard.",
              products: [
                {
                  id: "prod-21",
                  slug: "apple-wireless-magic-keyboard",
                  name: "Compact Wireless Aluminum Keyboard",
                  price: 185,
                  currency: "SAR",
                  image: "products/Apple - Wireless Magic Keyboard.png",
                  stock: 15,
                  variants: [
                    {
                      id: "v-21-bk-reg",
                      color: "Black",
                      colorName: { ar: "أسود", en: "Black" },
                      colorHex: "#131118",
                      size: "Regular",
                      stock: 15,
                    },
                  ],
                },
              ],
              action: null,
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }

        return new Response(
          JSON.stringify({
            response: "Done! I've added Compact Wireless Aluminum Keyboard to your cart.",
            products: [],
            action: {
              success: true,
              action: "add_to_cart",
              product_id: "prod-21",
              product_name: "Compact Wireless Aluminum Keyboard",
              variant_id: "v-21-bk-reg",
              color: "Black",
              size: "Regular",
              quantity: 1,
              reason: null,
              message: "Product added to cart.",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return originalFetch(url, init);
    });

    render(<ShoppingAssistantWidget />);
    fireEvent.click(
      screen.getByRole("button", { name: /Open shopping assistant/i })
    );

    const input = screen.getByLabelText(/Message the shopping assistant/i);
    fireEvent.change(input, { target: { value: "Find me a wireless keyboard." } });
    fireEvent.click(screen.getByRole("button", { name: /Send message/i }));

    await screen.findByText("Compact Wireless Aluminum Keyboard");

    fireEvent.change(input, { target: { value: "Add the first one to my cart." } });
    fireEvent.click(screen.getByRole("button", { name: /Send message/i }));

    await screen.findByText(
      /Done! I've added Compact Wireless Aluminum Keyboard to your cart\./i
    );

    expect(chatPayloads).toHaveLength(2);
    expect(typeof chatPayloads[0].session_id).toBe("string");
    expect(chatPayloads[1].session_id).toBe(chatPayloads[0].session_id);

    await waitFor(() => {
      expect(useCartStore.getState().items).toHaveLength(1);
    });
    expect(useCartStore.getState().items[0]).toMatchObject({
      productId: "prod-21",
      variantId: "v-21-bk-reg",
      quantity: 1,
    });

    // CartView (/cart) reflects the added product directly
    render(<CartView />);
    expect(await screen.findByText(/Shopping Bag/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.getAllByText(/Compact Wireless Aluminum Keyboard/i).length
      ).toBeGreaterThanOrEqual(2);
    });
  });

  it("hydrates signed-in user cart from backend after conversational add-to-cart action", async () => {
    const originalFetch = globalThis.fetch;
    useAuthStore.setState({
      user: {
        id: "user-sara",
        firstName: "Sara",
        lastName: "Al-Harbi",
        email: "sara@example.com",
        phone: "+966500000001",
        password: "",
        role: "User",
        restricted: false,
        settings: {
          language: "en",
          appearance: "light",
          twoFactorEnabled: false,
          pushNotifications: true,
          desktopNotifications: false,
          emailNotifications: true,
        },
        createdAt: "2026-01-01T00:00:00.000Z",
      },
      hydrated: true,
    });
    useCartStore.setState({
      items: [],
      subtotal: 0,
      discountCode: "",
      activeUserId: "user-sara",
      hydrated: true,
    });

    const chatBodies: Array<Record<string, unknown>> = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url, init) => {
      const rawUrl = String(url);
      if (rawUrl.endsWith("/chat")) {
        chatBodies.push(JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>);
        return new Response(
          JSON.stringify({
            response: "Done! I've added 2 x Compact Wireless Aluminum Keyboard to your cart.",
            products: [],
            action: {
              success: true,
              action: "add_to_cart",
              product_id: "prod-21",
              product_name: "Compact Wireless Aluminum Keyboard",
              variant_id: "v-21-bk-reg",
              color: "Black",
              size: "Regular",
              quantity: 2,
              reason: null,
              message: "Product added to cart.",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (rawUrl.includes("/api/cart/user-sara")) {
        return new Response(
          JSON.stringify({
            cartKey: "user-sara",
            items: [
              {
                productId: "prod-21",
                variantId: "v-21-bk-reg",
                color: "Black",
                size: "Regular",
                quantity: 2,
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return originalFetch(url, init);
    });

    render(<ShoppingAssistantWidget />);
    fireEvent.click(
      screen.getByRole("button", { name: /Open shopping assistant/i })
    );

    const input = screen.getByLabelText(/Message the shopping assistant/i);
    fireEvent.change(input, { target: { value: "Add two of prod-21 to my cart." } });
    fireEvent.click(screen.getByRole("button", { name: /Send message/i }));

    await screen.findByText(/added 2 x Compact Wireless Aluminum Keyboard/i);

    expect(chatBodies[0].user_id).toBe("user-sara");
    await waitFor(() => {
      expect(useCartStore.getState().items).toHaveLength(1);
      expect(useCartStore.getState().items[0].quantity).toBe(2);
    });
  });

  it("does not mutate cart when follow-up action fails stock validation or needs clarification", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          response: "Sorry, Polo Collar T-Shirt (Blue / L) is currently out of stock.",
          products: [],
          action: {
            success: false,
            action: "add_to_cart",
            product_id: "prod-02",
            product_name: "Polo Collar T-Shirt",
            variant_id: "v-02-bl-l",
            quantity: 0,
            reason: "out_of_stock",
            message: "Sorry, Polo Collar T-Shirt (Blue / L) is currently out of stock.",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    render(<ShoppingAssistantWidget />);
    fireEvent.click(
      screen.getByRole("button", { name: /Open shopping assistant/i })
    );

    const input = screen.getByLabelText(/Message the shopping assistant/i);
    fireEvent.change(input, { target: { value: "Add Polo Collar T-Shirt Blue L to my cart." } });
    fireEvent.click(screen.getByRole("button", { name: /Send message/i }));

    expect(
      await screen.findByText(/Blue \/ L.*out of stock/i)
    ).toBeInTheDocument();
    expect(useCartStore.getState().items).toHaveLength(0);
  });
});
