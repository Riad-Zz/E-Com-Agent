import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuthStore } from "@/stores/use-auth-store";
import { useLocaleStore } from "@/stores/use-locale-store";

vi.mock("next/font/google", () => ({
  IBM_Plex_Sans_Arabic: () => ({ variable: "--font-arabic" }),
  Plus_Jakarta_Sans: () => ({ variable: "--font-latin" }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

describe("Responsive Task 1: Platform foundation & storefront chrome", () => {
  beforeEach(() => {
    window.localStorage.clear();
    useLocaleStore.setState({ locale: "en", dir: "ltr" });
    useAuthStore.setState({ user: null, hydrated: true });
  });

  it("exports mobile viewport-fit=cover and interactiveWidget=resizes-content in RootLayout", async () => {
    const layoutMod = await import("@/app/layout");
    expect(layoutMod).toHaveProperty("viewport");
    expect(
      (layoutMod as unknown as { viewport: Record<string, unknown> }).viewport
    ).toMatchObject({
      width: "device-width",
      initialScale: 1,
      viewportFit: "cover",
      interactiveWidget: "resizes-content",
      themeColor: "#ffffff",
    });
  });

  it("defines reduced-motion, scrollbar hiding, and hover-gated interaction rules in globals.css", () => {
    const cssPath = path.resolve(process.cwd(), "src/app/globals.css");
    const css = fs.readFileSync(cssPath, "utf8");

    expect(css).toContain(".uneed-marquee-mask");
    expect(css).toContain(".no-scrollbar");
    expect(css).toMatch(/@media\s*\(hover:\s*hover\)\s*and\s*\(pointer:\s*fine\)/);
    expect(css).toContain(".uneed-hover-cta");
    expect(css).toContain("prefers-reduced-motion: reduce");
  });

  it("renders Table inside a horizontally scrollable container wrapper", () => {
    const { container } = render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Order #101</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    const wrapper = container.querySelector('[data-slot="table-container"]');
    expect(wrapper).toBeInTheDocument();
    expect(wrapper).toHaveClass("overflow-x-auto");
  });

  it("keeps SiteHeader top bar compact on mobile and exposes search modal plus mobile drawer nav", () => {
    render(
      <TooltipProvider>
        <SiteHeader />
      </TooltipProvider>
    );

    const langBtn = screen.getByRole("button", { name: /English|العربية/i });
    expect(langBtn).toBeInTheDocument();
    expect(langBtn).toHaveClass("size-9", "sm:w-auto");

    const loginLink = screen.getByRole("link", { name: /Login/i });
    expect(loginLink).toBeInTheDocument();

    const searchTrigger = screen.getByRole("button", { name: /Search/i });
    fireEvent.click(searchTrigger);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });

    const menuTrigger = screen.getByRole("button", { name: /Menu|Account Menu|قائمة/i });
    fireEvent.click(menuTrigger);

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("link", { name: /^Shop$/i })).toHaveAttribute(
      "href",
      "/shop"
    );
  });

  it("renders responsive SiteFooter bottom row and payment badges", () => {
    render(<SiteFooter />);
    const copyright = screen.getByText(/UNeed/i, { selector: "p" });
    const bottomBar = copyright.parentElement;
    expect(bottomBar).toHaveClass("flex-col", "sm:flex-row");
    expect(screen.getByText("Mada")).toBeInTheDocument();
    expect(screen.getByText("Apple Pay")).toBeInTheDocument();
  });
});
