import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SiteHeader } from "@/components/layout/site-header";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useAuthStore } from "@/stores/use-auth-store";

const pushMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/shop",
  useSearchParams: () => new URLSearchParams("category=women"),
}));

describe("UNeed Task 6: SiteHeader, Shop Mega Menu, Language Toggle & Demo Switcher", () => {
  beforeEach(() => {
    window.localStorage.clear();
    pushMock.mockReset();
    useLocaleStore.setState({ locale: "ar", dir: "rtl" });
    useAuthStore.setState({ user: null, hydrated: true });
  });

  it("toggles Saudi Arabic RTL to English LTR on the current page without navigating away", () => {
    render(
      <TooltipProvider>
        <SiteHeader />
      </TooltipProvider>
    );

    const langBtn = screen.getByRole("button", { name: /English|العربية/i });
    fireEvent.click(langBtn);

    expect(useLocaleStore.getState().locale).toBe("en");
    expect(document.documentElement.dir).toBe("ltr");
    expect(pushMock).not.toHaveBeenCalled();
    expect(screen.getByText("Home")).toBeInTheDocument();
  });

  it("opens Shop Mega Menu with category links and keeps role switching off the header", () => {
    useLocaleStore.setState({ locale: "en", dir: "ltr" });
    render(
      <TooltipProvider>
        <SiteHeader />
      </TooltipProvider>
    );

    const shopTrigger = screen.getByRole("button", { name: /Shop/i });
    fireEvent.click(shopTrigger);

    expect(screen.getByRole("link", { name: "Casual Shirts" })).toHaveAttribute(
      "href",
      "/shop?category=men&sub=casual-shirts"
    );
    expect(screen.queryByRole("button", { name: /Admin/i })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Login/i })).toHaveAttribute(
      "href",
      "/login"
    );
  });
});
