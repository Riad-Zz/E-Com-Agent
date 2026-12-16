import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import productsSeed from "@/data/products.json";
import type { Product } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useWishlistStore } from "@/stores/use-wishlist-store";
import { AuthSplitShell } from "@/modules/auth/auth-split-shell";
import { LoginForm } from "@/modules/auth/login-form";
import { VerifyOtpForm } from "@/modules/auth/verify-otp-form";
import { OrderSummaryCard } from "@/modules/cart/order-summary-card";
import { CheckoutStepper } from "@/modules/checkout/checkout-stepper";
import { MockPaymentModal } from "@/modules/checkout/mock-payment-modal";
import { OrderConfirmedModal } from "@/modules/checkout/order-confirmed-modal";
import { PaymentStep } from "@/modules/checkout/payment-step";
import { WishlistView } from "@/modules/wishlist/wishlist-view";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams("email=sara@uneed.sa"),
}));

describe("Responsive Task 3: Cart, Wishlist, Checkout & Auth flows", () => {
  const products = productsSeed as Product[];

  beforeEach(() => {
    window.localStorage.clear();
    useLocaleStore.setState({ locale: "en", dir: "ltr" });
    useWishlistStore.setState({
      productIds: [products[0].id, products[1].id],
      products: [products[0], products[1]],
      activeUserId: null,
      hydrated: true,
    });
  });

  it("renders WishlistView in a 2-col mobile grid with single Move to Cart CTA per card", () => {
    const { container } = render(<WishlistView />);
    const grid = container.querySelector(".grid-cols-2");
    expect(grid).toBeInTheDocument();

    const moveBtns = screen.getAllByRole("button", { name: /Move to Cart/i });
    expect(moveBtns).toHaveLength(2);
  });

  it("sizes VerifyOtpForm and LoginForm 2FA OTP slots compactly to fit 320px viewports without overflow", async () => {
    const { container, unmount } = render(<VerifyOtpForm />);
    const group = container.querySelector('[data-slot="input-otp-group"]');
    const slot = container.querySelector('[data-slot="input-otp-slot"]');
    expect(group).toHaveClass("gap-2", "sm:gap-3");
    expect(slot).toHaveClass("size-11", "sm:size-13");
    unmount();

    const { container: loginContainer } = render(<LoginForm />);
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "omar@uneed.sa" },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: "Password123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Login$/i }));

    await waitFor(() => {
      expect(screen.getByText(/Enter OTP/i)).toBeInTheDocument();
    });

    const loginOtpGroup = loginContainer.querySelector('[data-slot="input-otp-group"]');
    const loginOtpSlot = loginContainer.querySelector('[data-slot="input-otp-slot"]');
    expect(loginOtpGroup).toHaveClass("gap-2", "sm:gap-3");
    expect(loginOtpSlot).toHaveClass("size-11", "sm:size-12");
  });

  it("renders AuthSplitShell with responsive grid and mobile header logo", () => {
    const { container } = render(
      <AuthSplitShell
        imagePath="models/Login Model - Woman in Blue Beanie.jpg"
        imageAlt="Login"
        backHref="/login"
      >
        <div>Form</div>
      </AuthSplitShell>
    );
    const panel = container.querySelector(".px-6.py-8.sm\\:px-12");
    expect(panel).toBeInTheDocument();
    const mobileLogoWrap = container.querySelector("a.lg\\:hidden");
    expect(mobileLogoWrap).toBeInTheDocument();
  });

  it("centers CheckoutStepper labels and removes mobile card form indent in PaymentStep", () => {
    const { container: stepperContainer } = render(<CheckoutStepper currentStep={2} />);
    const stepLabel = screen.getByText(/Payment/i);
    expect(stepLabel).toHaveClass("text-center");
    expect(stepperContainer.querySelector("ol")).toBeInTheDocument();

    const { container: payContainer } = render(
      <PaymentStep
        userId="u-1"
        savedCards={[]}
        paymentMethod="card"
        selectedCardId=""
        onPaymentMethodChange={() => {}}
        onSelectedCardIdChange={() => {}}
        onSavedCardsChange={() => {}}
        onContinue={() => {}}
      />
    );
    expect(payContainer.querySelector(".ps-0.sm\\:ps-6")).toBeInTheDocument();
  });

  it("adds max-h-[90dvh] overflow-y-auto on MockPaymentModal", () => {
    render(
      <MockPaymentModal
        open={true}
        onOpenChange={() => {}}
        paymentLabel="Mada"
        amount={200}
        submitting={false}
        onApprove={async () => {}}
      />
    );
    expect(screen.getByRole("dialog")).toHaveClass("max-h-[90dvh]", "overflow-y-auto");
  });

  it("keeps OrderSummaryCard promo input flexible on narrow screens", () => {
    render(<OrderSummaryCard />);
    expect(screen.getByRole("textbox")).toHaveClass("min-w-0", "flex-1");
  });

  it("keeps OrderConfirmedModal scrollable on short mobile screens", () => {
    render(
      <OrderConfirmedModal
        order={{
          id: "ord-1",
          reference: "#UND-1",
          userId: "u-1",
          customerName: "Sara",
          customerEmail: "sara@uneed.sa",
          customerPhone: "+966500000000",
          shippingAddress: {
            fullName: "Sara",
            phone: "+966500000000",
            building: "12",
            street: "Olaya",
            city: "Riyadh",
            postalCode: "12345",
            region: "Riyadh",
          },
          paymentMethod: "cod",
          paymentLabel: "COD",
          items: [],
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
    expect(screen.getByRole("dialog")).toHaveClass("max-h-[90dvh]", "overflow-y-auto");
  });
});
