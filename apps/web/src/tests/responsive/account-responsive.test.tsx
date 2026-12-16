import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import usersSeed from "@/data/users.json";
import type { User } from "@/types/domain";
import { useAuthStore } from "@/stores/use-auth-store";
import { useLocaleStore } from "@/stores/use-locale-store";
import { AccountSidebarShell } from "@/modules/account/account-sidebar-shell";
import { OrderDetailModal } from "@/modules/account/order-detail-modal";
import { OrdersList } from "@/modules/account/orders-list";
import { SettingsPanel } from "@/modules/account/settings-panel";
import { WriteReviewModal } from "@/modules/account/write-review-modal";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/account",
}));

describe("Responsive Task 4: Customer account shell & sub-pages", () => {
  const demoUser = (usersSeed as User[])[0];

  beforeEach(() => {
    window.localStorage.clear();
    useLocaleStore.setState({ locale: "en", dir: "ltr" });
    useAuthStore.setState({ user: demoUser, hydrated: true });
  });

  it("renders AccountSidebarShell as a single horizontal scrollable pill nav below lg and vertical sidebar on lg+", () => {
    render(
      <AccountSidebarShell>
        <div>Account body</div>
      </AccountSidebarShell>
    );

    const nav = screen.getByRole("navigation");
    expect(nav).toHaveClass("overflow-x-auto", "lg:flex-col", "lg:overflow-visible");

    const links = within(nav).getAllByRole("link");
    expect(links).toHaveLength(7);
    for (const link of links) {
      expect(link).toHaveClass("shrink-0", "whitespace-nowrap");
    }
  });

  it("uses full-width mobile filter select in OrdersList and scrollable account dialogs", () => {
    render(<OrdersList />);
    const select = screen.getByRole("combobox");
    expect(select).toHaveClass("w-full", "sm:w-44");

    render(
      <OrderDetailModal
        order={{
          id: "ord-1",
          reference: "#UND-1",
          userId: demoUser.id,
          customerName: "Sara",
          customerEmail: demoUser.email,
          customerPhone: demoUser.phone,
          shippingAddress: {
            fullName: "Sara",
            phone: demoUser.phone,
            building: "12",
            street: "Olaya",
            city: "Riyadh",
            postalCode: "12345",
            region: "Riyadh",
          },
          paymentMethod: "cod",
          paymentLabel: "COD",
          items: [
            {
              productId: "prod-01",
              variantId: "v-1",
              productName: { en: "Item One", ar: "منتج" },
              brand: "UNeed",
              color: "Black",
              size: "M",
              quantity: 1,
              unitPrice: 100,
              lineTotal: 100,
              image: "products/Allen Solly - Brown Leather Jacket.png",
            },
          ],
          subtotal: 100,
          discountAmount: 0,
          deliveryCharge: 0,
          total: 100,
          status: "Pending",
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
        }}
        onClose={() => {}}
      />
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveClass("max-h-[90dvh]", "overflow-y-auto");
    expect(dialog.querySelector(".flex-wrap")).toBeInTheDocument();
    expect(within(dialog).getByText(/Item One/i).closest(".flex.items-center")?.querySelector(".shrink-0.font-bold")).toBeInTheDocument();
  });

  it("keeps SettingsPanel select triggers shrink-0 on narrow phones", () => {
    render(<SettingsPanel />);
    const comboboxes = screen.getAllByRole("combobox");
    expect(comboboxes.length).toBeGreaterThanOrEqual(2);
    for (const combo of comboboxes) {
      expect(combo).toHaveClass("shrink-0");
    }
  });

  it("keeps WriteReviewModal scrollable on short mobile screens", () => {
    render(
      <WriteReviewModal
        item={{
          productId: "prod-01",
          variantId: "v-1",
          productName: { en: "Item", ar: "منتج" },
          brand: "UNeed",
          color: "Black",
          size: "M",
          quantity: 1,
          unitPrice: 100,
          lineTotal: 100,
          image: "products/Allen Solly - Brown Leather Jacket.png",
        }}
        onClose={() => {}}
      />
    );
    expect(screen.getByRole("dialog")).toHaveClass("max-h-[90dvh]", "overflow-y-auto");
  });
});
