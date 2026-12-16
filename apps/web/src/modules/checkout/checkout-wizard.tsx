"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FiAlertTriangle, FiShoppingBag } from "react-icons/fi";
import type {
  Address,
  Order,
  PaymentMethodType,
  SavedCard,
} from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { useCartStore } from "@/stores/use-cart-store";
import { accountRepository } from "@/repositories/account-repository";
import {
  ordersRepository,
  type StockConflictItem,
} from "@/repositories/orders-repository";
import {
  computeOrderTotals,
  formatCardBrand,
  getAddressBuilding,
  getAddressFullName,
  getAddressStreet,
  getUserFullName,
  getUserFullNameLocalized,
} from "@/lib/formatters";
import { getDictionary } from "@/dictionaries";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { OrderSummaryCard } from "@/modules/cart/order-summary-card";
import {
  CheckoutStepper,
  type CheckoutStepId,
} from "@/modules/checkout/checkout-stepper";
import { ShippingStep } from "@/modules/checkout/shipping-step";
import { PaymentStep } from "@/modules/checkout/payment-step";
import { ReviewStep } from "@/modules/checkout/review-step";
import { MockPaymentModal } from "@/modules/checkout/mock-payment-modal";
import { OrderConfirmedModal } from "@/modules/checkout/order-confirmed-modal";

export function CheckoutWizard() {
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const user = useAuthStore((s) => s.user);
  const authHydrated = useAuthStore((s) => s.hydrated);

  const items = useCartStore((s) => s.items);
  const subtotal = useCartStore((s) => s.subtotal);
  const discountCode = useCartStore((s) => s.discountCode);
  const cartHydrated = useCartStore((s) => s.hydrated);
  const clearCart = useCartStore((s) => s.clearCart);

  const [step, setStep] = React.useState<CheckoutStepId>(1);
  const [addresses, setAddresses] = React.useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = React.useState("");
  const [savedCards, setSavedCards] = React.useState<SavedCard[]>([]);
  const [paymentMethod, setPaymentMethod] =
    React.useState<PaymentMethodType>("card");
  const [selectedCardId, setSelectedCardId] = React.useState("");
  const [gatewayOpen, setGatewayOpen] = React.useState(false);
  const [placingOrder, setPlacingOrder] = React.useState(false);
  const [confirmedOrder, setConfirmedOrder] = React.useState<Order | null>(
    null
  );
  const [estimatedDateIso, setEstimatedDateIso] = React.useState(
    "2026-02-26T12:00:00Z"
  );
  const [stockConflicts, setStockConflicts] = React.useState<
    StockConflictItem[]
  >([]);

  React.useEffect(() => {
    if (authHydrated && !user) {
      toast.info(t.cart.signInRequiredNotice);
      router.replace("/login?redirect=/checkout");
    }
  }, [authHydrated, router, t.cart.signInRequiredNotice, user]);

  React.useEffect(() => {
    if (!user) return;
    let active = true;
    void Promise.all([
      accountRepository.listAddresses(user.id),
      accountRepository.listSavedCards(user.id),
    ]).then(([addrs, cards]) => {
      if (!active) return;
      setAddresses(addrs);
      const defaultAddr = addrs.find((a) => a.isDefault) ?? addrs[0];
      if (defaultAddr) setSelectedAddressId(defaultAddr.id);
      setSavedCards(cards);
      if (cards[0]) setSelectedCardId(cards[0].id);
    });
    return () => {
      active = false;
    };
  }, [user]);

  const activeAddress =
    addresses.find((a) => a.id === selectedAddressId) ?? addresses[0];
  const activeCard =
    savedCards.find((c) => c.id === selectedCardId) ?? savedCards[0];

  const paymentLabel =
    paymentMethod === "card"
      ? activeCard
        ? `${formatCardBrand(activeCard.brand, locale)} (•••• ${activeCard.last4})`
        : t.checkout.cardMethodLabel
      : paymentMethod === "apple_pay"
        ? t.checkout.applePayLabel
        : paymentMethod === "google_pay"
          ? t.checkout.googlePayLabel
          : t.checkout.codLabel;

  const paymentLabelLocalized =
    paymentMethod === "card"
      ? activeCard
        ? {
            ar: `${formatCardBrand(activeCard.brand, "ar")} (•••• ${activeCard.last4})`,
            en: `${formatCardBrand(activeCard.brand, "en")} (•••• ${activeCard.last4})`,
          }
        : { ar: "بطاقة بنكية", en: "Debit/Credit Card" }
      : paymentMethod === "apple_pay"
        ? { ar: "Apple Pay", en: "Apple Pay" }
        : paymentMethod === "google_pay"
          ? { ar: "Google Pay", en: "Google Pay" }
          : { ar: "الدفع عند الاستلام", en: "Cash on Delivery" };

  const totals = computeOrderTotals(subtotal, discountCode);

  const executePlaceOrder = async () => {
    if (!user || !activeAddress) {
      toast.error(t.checkout.selectAddressError);
      return;
    }

    setPlacingOrder(true);
    setStockConflicts([]);
    try {
      const result = await ordersRepository.placeOrder({
        userId: user.id,
        customerName: getUserFullName(user, locale),
        customerNameLocalized: getUserFullNameLocalized(user),
        customerEmail: user.email,
        customerPhone: activeAddress.phone || user.phone,
        shippingAddress: {
          fullName: getAddressFullName(activeAddress, locale),
          ...(activeAddress.fullNameLocalized
            ? { fullNameLocalized: activeAddress.fullNameLocalized }
            : {}),
          phone: activeAddress.phone,
          building: getAddressBuilding(activeAddress, locale),
          ...(activeAddress.buildingLocalized
            ? { buildingLocalized: activeAddress.buildingLocalized }
            : {}),
          street: getAddressStreet(activeAddress, locale),
          ...(activeAddress.streetLocalized
            ? { streetLocalized: activeAddress.streetLocalized }
            : {}),
          city: activeAddress.city,
          postalCode: activeAddress.postalCode,
          region: activeAddress.region,
        },
        paymentMethod,
        paymentLabel,
        paymentLabelLocalized,
        items: items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          color: item.color,
          size: item.size,
          quantity: item.quantity,
        })),
        discountCode: totals.appliedCode ?? undefined,
      });

      if (!result.ok) {
        if (result.error === "insufficient_stock" && result.conflicts) {
          setStockConflicts(result.conflicts);
          setGatewayOpen(false);
          await useCartStore.getState().hydrateForUser(user.id);
          const names = result.conflicts
            .map(
              (c) =>
                `${locale === "ar" ? c.titleAr : c.titleEn} (${c.color}/${c.size})`
            )
            .join(", ");
          toast.error(
            t.checkout.insufficientStockError.replace("{items}", names)
          );
          return;
        }
        toast.error(t.common.outOfStock);
        return;
      }

      setGatewayOpen(false);
      setConfirmedOrder(result.order);
      await clearCart();
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleReviewPlaceOrder = () => {
    if (paymentMethod === "cod") {
      void executePlaceOrder();
      return;
    }
    setGatewayOpen(true);
  };

  if (!authHydrated || !user) {
    return (
      <div className="mx-auto max-w-[1240px] px-4 py-14 text-sm text-muted-foreground sm:px-6">
        {t.common.loading}
      </div>
    );
  }

  if (cartHydrated && items.length === 0 && !confirmedOrder) {
    return (
      <section className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6">
        <Empty className="min-h-80 border border-dashed border-border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FiShoppingBag aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>{t.cart.emptyTitle}</EmptyTitle>
            <EmptyDescription>{t.cart.emptyDescription}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild>
              <Link href="/shop">{t.cart.continueShopping}</Link>
            </Button>
          </EmptyContent>
        </Empty>
      </section>
    );
  }

  const pageHeading =
    step === 1
      ? t.checkout.shippingTitle
      : step === 2
        ? t.checkout.paymentTitle
        : t.checkout.reviewTitle;

  return (
    <section className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6 lg:py-14">
      <h1 className="mb-8 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        {pageHeading}
      </h1>

      {stockConflicts.length > 0 ? (
        <Alert variant="destructive" className="mb-6">
          <FiAlertTriangle className="size-4" aria-hidden="true" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {t.checkout.insufficientStockError.replace(
                "{items}",
                stockConflicts
                  .map(
                    (c) =>
                      `${locale === "ar" ? c.titleAr : c.titleEn} (${c.color}/${c.size}: ${c.available})`
                  )
                  .join(" · ")
              )}
            </span>
            <Link href="/cart" className="font-semibold underline">
              {t.cart.pageTitle}
            </Link>
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <CheckoutStepper currentStep={step} onSelectStep={setStep} />

          {step === 1 ? (
            <ShippingStep
              userId={user.id}
              addresses={addresses}
              selectedAddressId={selectedAddressId}
              onSelectAddress={setSelectedAddressId}
              onAddressesChange={setAddresses}
              onDeliverHere={() => setStep(2)}
            />
          ) : null}

          {step === 2 ? (
            <PaymentStep
              userId={user.id}
              savedCards={savedCards}
              paymentMethod={paymentMethod}
              selectedCardId={selectedCardId}
              onPaymentMethodChange={setPaymentMethod}
              onSelectedCardIdChange={setSelectedCardId}
              onSavedCardsChange={setSavedCards}
              onContinue={() => {
                setEstimatedDateIso(
                  new Date(Date.now() + 3 * 86400000).toISOString()
                );
                setStep(3);
              }}
            />
          ) : null}

          {step === 3 && activeAddress ? (
            <ReviewStep
              items={items}
              address={activeAddress}
              paymentLabel={paymentLabel}
              estimatedDateIso={estimatedDateIso}
              onEditAddress={() => setStep(1)}
              onEditPayment={() => setStep(2)}
            />
          ) : null}
        </div>

        <div className="lg:sticky lg:top-24 lg:col-span-4">
          <OrderSummaryCard
            ctaLabel={step === 3 ? t.checkout.placeOrderCta : undefined}
            onCtaClick={step === 3 ? handleReviewPlaceOrder : undefined}
            ctaLoading={placingOrder}
            ctaDisabled={step === 3 && !activeAddress}
          />
        </div>
      </div>

      <MockPaymentModal
        open={gatewayOpen}
        onOpenChange={setGatewayOpen}
        paymentLabel={paymentLabel}
        amount={totals.grandTotal}
        submitting={placingOrder}
        onApprove={executePlaceOrder}
      />

      <OrderConfirmedModal
        order={confirmedOrder}
        onClose={() => {
          setConfirmedOrder(null);
          router.push("/account/orders");
        }}
      />
    </section>
  );
}
