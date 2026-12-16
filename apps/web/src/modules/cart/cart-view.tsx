"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { FiShoppingBag } from "react-icons/fi";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useCartStore } from "@/stores/use-cart-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { getDictionary } from "@/dictionaries";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { CartItemRow } from "@/modules/cart/cart-item-row";
import { OrderSummaryCard } from "@/modules/cart/order-summary-card";

export function CartView() {
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const items = useCartStore((s) => s.items);
  const hydrated = useCartStore((s) => s.hydrated);
  const hydrateForUser = useCartStore((s) => s.hydrateForUser);
  const user = useAuthStore((s) => s.user);

  React.useEffect(() => {
    if (hydrated) {
      void hydrateForUser(user?.id ?? null);
    }
  }, [hydrated, hydrateForUser, user?.id]);

  const hasOutOfStockItem = items.some(
    (item) => !item.inStock || item.maxAvailable <= 0
  );

  const handleCheckout = () => {
    if (!user) {
      toast.info(t.cart.signInRequiredNotice);
      router.push("/login?redirect=/checkout");
      return;
    }
    router.push("/checkout");
  };

  if (hydrated && items.length === 0) {
    return (
      <section className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6">
        <h1 className="mb-8 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {t.cart.pageTitle}
        </h1>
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

  return (
    <section className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6 lg:py-14">
      <h1 className="mb-8 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        {t.cart.pageTitle}
      </h1>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="hidden grid-cols-[minmax(0,2.2fr)_1fr_1.1fr_1fr_auto] items-center gap-4 border-b border-border pb-3 text-sm font-semibold text-foreground md:grid">
            <span>{t.cart.productsCol}</span>
            <span>{t.cart.priceCol}</span>
            <span>{t.cart.quantityCol}</span>
            <span>{t.cart.subtotalCol}</span>
            <span className="w-9" />
          </div>

          <AnimatePresence mode="popLayout">
            {items.map((item) => (
              <motion.div
                key={`${item.productId}::${item.variantId}`}
                layout
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                <CartItemRow item={item} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <div className="lg:sticky lg:top-24 lg:col-span-4">
          <OrderSummaryCard
            ctaLabel={t.cart.proceedToCheckout}
            onCtaClick={handleCheckout}
            ctaDisabled={items.length === 0 || hasOutOfStockItem}
          />
        </div>
      </div>
    </section>
  );
}
