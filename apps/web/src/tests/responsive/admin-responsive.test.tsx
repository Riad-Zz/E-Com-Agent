import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import categoriesSeed from "@/data/categories.json";
import ordersSeed from "@/data/orders.json";
import productsSeed from "@/data/products.json";
import usersSeed from "@/data/users.json";
import type { Category, Order, Product, User } from "@/types/domain";
import { useAdminStore } from "@/stores/use-admin-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { useLocaleStore } from "@/stores/use-locale-store";
import { AdminSettingsView } from "@/modules/admin/admin-settings-view";
import { AdminShell } from "@/modules/admin/admin-shell";
import { InventoryView } from "@/modules/admin/inventory-view";
import { OrderStatusChart } from "@/modules/admin/order-status-chart";
import { OrdersManagementView } from "@/modules/admin/orders-management-view";
import { ShippingView } from "@/modules/admin/shipping-view";
import { TopSellingProductsCard } from "@/modules/admin/top-selling-products-card";
import { TransactionsView } from "@/modules/admin/transactions-view";
import { UserDetailModal } from "@/modules/admin/user-detail-modal";
import { UsersManagementView } from "@/modules/admin/users-management-view";

vi.mock("@/components/ui/dotted-map", () => ({
  DottedMap: () => <svg data-testid="dotted-map-mock" />,
}));

vi.mock("@number-flow/react", () => ({
  default: ({ value }: { value: number }) => <span>{value}</span>,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/admin",
}));

describe("Responsive Task 5: Admin shell, charts & dual-view mobile cards", () => {
  const adminUser = (usersSeed as User[]).find((u) => u.role === "Admin")!;
  const products = productsSeed as Product[];
  const categories = categoriesSeed as Category[];

  beforeEach(() => {
    window.localStorage.clear();
    useLocaleStore.setState({ locale: "en", dir: "ltr" });
    useAuthStore.setState({ user: adminUser, hydrated: true });
    useAdminStore.setState({
      searchQuery: "",
      timeframe: "monthly",
      revision: 0,
      pendingOrdersCount: 2,
      lowStockVariantsCount: 1,
    });
  });

  it("renders AdminShell with desktop inline search, mobile search overlay trigger, and alerts popover", () => {
    render(
      <AdminShell>
        <div>Admin content</div>
      </AdminShell>
    );

    const searchInput = screen.getByPlaceholderText(/Search/i);
    const inputGroup = searchInput.closest('[data-slot="input-group"]');
    expect(inputGroup).toHaveClass("hidden", "md:flex");

    const openSearchBtn = screen.getByRole("button", { name: /Search dashboard/i });
    expect(openSearchBtn).toHaveClass("md:hidden");
    fireEvent.click(openSearchBtn);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });

    const notifBtn = screen.getByRole("button", { name: /Dashboard Alerts/i });
    fireEvent.click(notifBtn);
    expect(document.querySelector('[data-slot="popover-content"]')).toBeInTheDocument();
  });

  it("renders TopSellingProductsCard with responsive filter select and scrollable table", () => {
    const { container } = render(
      <TopSellingProductsCard
        topProducts={[
          {
            productId: products[0].id,
            name: products[0].name,
            brand: products[0].brand,
            image: products[0].images[0],
            unitsSold: 14,
            revenue: 1400,
          },
        ]}
        products={products}
        categories={categories}
        searchQuery=""
      />
    );

    expect(screen.getByRole("combobox")).toHaveClass("w-full", "sm:w-48");
    expect(container.querySelector('[data-slot="table-container"]')).toHaveClass("overflow-x-auto");
  });

  it("renders OrdersManagementView with single-row scrollable TabsList and overflow-safe table", async () => {
    const { container } = render(<OrdersManagementView />);

    await waitFor(() => {
      expect(screen.getByRole("table")).toBeInTheDocument();
    });

    const tablist = screen.getByRole("tablist");
    expect(tablist).toHaveClass("flex-nowrap");
    expect(tablist.parentElement).toHaveClass("overflow-x-auto");
    for (const tab of within(tablist).getAllByRole("tab")) {
      expect(tab).toHaveClass("flex-none", "shrink-0", "whitespace-nowrap");
    }
    expect(container.querySelector('[data-slot="table-container"]')).toHaveClass("overflow-x-auto");
  });

  it("renders InventoryView scrollable table with inline expandable variant stock", async () => {
    const { container } = render(<InventoryView />);

    await waitFor(() => {
      expect(screen.getByRole("table")).toBeInTheDocument();
    });

    expect(container.querySelector('[data-slot="table-container"]')).toHaveClass("overflow-x-auto");
    const expandBtns = screen.getAllByRole("button", { name: /Expand variants/i });
    expect(expandBtns.length).toBeGreaterThan(0);
    fireEvent.click(expandBtns[0]);
    expect(screen.getByText(/Per-\(Color, Size\) Variants/i)).toBeInTheDocument();
  });

  it("renders overflow-safe tables and scrollable tab strips on TransactionsView, ShippingView, and UsersManagementView", async () => {
    const { container: txnContainer } = render(<TransactionsView />);
    await waitFor(() => {
      expect(within(txnContainer).getByRole("table")).toBeInTheDocument();
    });
    expect(txnContainer.querySelector('[data-slot="table-container"]')).toHaveClass("overflow-x-auto");

    const { container: shipContainer } = render(<ShippingView />);
    await waitFor(() => {
      expect(within(shipContainer).getByRole("table")).toBeInTheDocument();
    });
    expect(shipContainer.querySelector('[data-slot="table-container"]')).toHaveClass("overflow-x-auto");

    const { container: usersContainer } = render(<UsersManagementView />);
    await waitFor(() => {
      expect(within(usersContainer).getByRole("table")).toBeInTheDocument();
    });
    const usersTablist = within(usersContainer).getByRole("tablist");
    expect(usersTablist).toHaveClass("flex-nowrap");
    expect(usersTablist.parentElement).toHaveClass("overflow-x-auto");
    expect(usersContainer.querySelector('[data-slot="table-container"]')).toHaveClass("overflow-x-auto");
  });

  it("adjusts OrderStatusChart mobile height, AdminSettingsView filter width, and UserDetailModal wrapping", () => {
    const { container: chartContainer } = render(
      <OrderStatusChart
        data={[
          {
            key: "jan",
            label: "Jan",
            totalRevenue: 1000,
            deliveredRevenue: 800,
            ordersCount: 4,
            unitsSold: 6,
          },
        ]}
        timeframe="monthly"
        onTimeframeChange={() => {}}
      />
    );
    expect(chartContainer.querySelector(".h-\\[220px\\].sm\\:h-\\[280px\\]")).toBeInTheDocument();

    render(<AdminSettingsView />);
    expect(screen.getByRole("combobox")).toHaveClass("w-full", "sm:w-40");

    const customer = (usersSeed as User[]).find((u) => u.role === "User")!;
    const customerOrders = (ordersSeed as Order[]).filter((o) => o.userId === customer.id);
    render(
      <UserDetailModal
        user={customer}
        orders={customerOrders}
        currentAdminId={adminUser.id}
        onClose={() => {}}
        onUpdated={() => {}}
      />
    );
    const modal = screen.getByRole("dialog");
    expect(modal.querySelector(".flex-wrap")).toBeInTheDocument();
  });
});
