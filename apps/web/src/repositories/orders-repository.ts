import ordersSeed from "@/data/orders.json";
import type {
  Address,
  CartItemRef,
  LocalizedText,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethodType,
} from "@/types/domain";
import { getDeltas, saveDeltas } from "@/lib/storage";
import { computeOrderTotals, getVariantKey } from "@/lib/formatters";
import { catalogRepository } from "@/repositories/catalog-repository";
import { accountRepository } from "@/repositories/account-repository";

export interface StockConflictItem {
  productId: string;
  variantId: string;
  titleEn: string;
  titleAr: string;
  color: string;
  size: string;
  requested: number;
  available: number;
}

export interface PlaceOrderInput {
  userId: string;
  customerName: string;
  customerNameLocalized?: LocalizedText;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: Omit<Address, "id" | "userId" | "isDefault">;
  paymentMethod: PaymentMethodType;
  paymentLabel: string;
  paymentLabelLocalized?: LocalizedText;
  items: CartItemRef[];
  discountCode?: string;
}

export type PlaceOrderResult =
  | { ok: true; order: Order }
  | {
      ok: false;
      error: "unauthorized" | "empty_cart" | "insufficient_stock";
      conflicts?: StockConflictItem[];
    };

export type CancelOrderResult =
  | { ok: true; order: Order }
  | {
      ok: false;
      error:
        | "not_found"
        | "forbidden"
        | "cannot_cancel_shipped"
        | "already_canceled";
    };

function hydrateOrder(order: Order): Order {
  const deltas = getDeltas();
  const override = deltas.orderOverrides[order.id];
  return override
    ? {
        ...order,
        status: override.status,
        rejectionReason: override.rejectionReason ?? order.rejectionReason,
        rejectionReasonLocalized:
          override.rejectionReasonLocalized ?? order.rejectionReasonLocalized,
        updatedAt: override.updatedAt,
      }
    : order;
}

function getAllOrdersInternal(): Order[] {
  const deltas = getDeltas();
  const merged = [...deltas.orders, ...(ordersSeed as Order[])].map(
    hydrateOrder
  );
  return merged.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

async function restoreOrderVariantStock(order: Order): Promise<void> {
  for (const item of order.items) {
    const product = await catalogRepository.getProductById(item.productId);
    const variant = product?.variants.find((v) => v.id === item.variantId);
    if (product && variant) {
      await catalogRepository.updateVariantStock(
        product.id,
        variant.id,
        variant.stock + item.quantity
      );
    }
  }
}

export const ordersRepository = {
  async listOrders(filters?: {
    userId?: string;
    status?: OrderStatus | "all";
    query?: string;
  }): Promise<Order[]> {
    let orders = getAllOrdersInternal();
    if (filters?.userId) {
      orders = orders.filter((o) => o.userId === filters.userId);
    }
    if (filters?.status && filters.status !== "all") {
      orders = orders.filter((o) => o.status === filters.status);
    }
    if (filters?.query?.trim()) {
      const q = filters.query.trim().toLowerCase();
      orders = orders.filter(
        (o) =>
          o.reference.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          (o.customerNameLocalized?.en.toLowerCase().includes(q) ?? false) ||
          (o.customerNameLocalized?.ar.toLowerCase().includes(q) ?? false) ||
          o.items.some(
            (i) =>
              i.productName.en.toLowerCase().includes(q) ||
              i.productName.ar.toLowerCase().includes(q)
          )
      );
    }
    return orders;
  },

  async getOrderById(id: string): Promise<Order | null> {
    return getAllOrdersInternal().find((o) => o.id === id) ?? null;
  },

  async getOrderByReference(reference: string): Promise<Order | null> {
    return (
      getAllOrdersInternal().find(
        (o) => o.reference.toLowerCase() === reference.toLowerCase()
      ) ?? null
    );
  },

  async placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
    if (!input.userId) {
      return { ok: false, error: "unauthorized" };
    }
    if (!input.items.length) {
      return { ok: false, error: "empty_cart" };
    }

    const conflicts: StockConflictItem[] = [];
    const hydratedOrderItems: OrderItem[] = [];
    const remainingByKey = new Map<string, number>();
    const deductionsByKey = new Map<
      string,
      { productId: string; variantId: string; nextStock: number }
    >();

    for (const ref of input.items) {
      if (!Number.isInteger(ref.quantity) || ref.quantity <= 0) {
        conflicts.push({
          productId: ref.productId,
          variantId: ref.variantId,
          titleEn: ref.productId,
          titleAr: ref.productId,
          color: ref.color,
          size: ref.size,
          requested: ref.quantity,
          available: 0,
        });
        continue;
      }

      const product = await catalogRepository.getProductById(ref.productId);
      const variant = product?.variants.find((v) => v.id === ref.variantId);
      const key = getVariantKey(ref.productId, ref.variantId);
      const available = remainingByKey.has(key)
        ? remainingByKey.get(key)!
        : variant
          ? Math.max(0, variant.stock)
          : 0;

      if (!product || !variant || available < ref.quantity) {
        conflicts.push({
          productId: ref.productId,
          variantId: ref.variantId,
          titleEn: product?.name.en ?? ref.productId,
          titleAr: product?.name.ar ?? ref.productId,
          color: ref.color,
          size: ref.size,
          requested: ref.quantity,
          available,
        });
        continue;
      }

      const nextRemaining = available - ref.quantity;
      remainingByKey.set(key, nextRemaining);
      deductionsByKey.set(key, {
        productId: product.id,
        variantId: variant.id,
        nextStock: nextRemaining,
      });

      hydratedOrderItems.push({
        productId: product.id,
        variantId: variant.id,
        productName: product.name,
        brand: product.brand,
        image: product.images[0] ?? "",
        color: ref.color,
        size: ref.size,
        unitPrice: product.price,
        quantity: ref.quantity,
        lineTotal: Math.round(product.price * ref.quantity * 100) / 100,
      });
    }

    const deductions = Array.from(deductionsByKey.values());

    if (conflicts.length > 0) {
      return { ok: false, error: "insufficient_stock", conflicts };
    }

    const subtotal = hydratedOrderItems.reduce(
      (sum, item) => sum + item.lineTotal,
      0
    );
    const totals = computeOrderTotals(subtotal, input.discountCode);
    const now = new Date().toISOString();
    const numericSuffix = 1100 + getAllOrdersInternal().length + 1;
    const reference = `#UND-${numericSuffix}`;

    const resolvePaymentLabelLocalized = (): LocalizedText => {
      if (input.paymentLabelLocalized) return input.paymentLabelLocalized;
      if (input.paymentMethod === "cod") {
        return { ar: "الدفع عند الاستلام", en: "Cash on Delivery" };
      }
      if (input.paymentMethod === "apple_pay") {
        return { ar: "Apple Pay", en: "Apple Pay" };
      }
      if (input.paymentMethod === "google_pay") {
        return { ar: "Google Pay", en: "Google Pay" };
      }
      const arLabel = input.paymentLabel
        .replace(/\bMada\b/g, "مدى")
        .replace(/\bVisa\b/g, "فيزا")
        .replace(/\bMastercard\b/g, "ماستركارد");
      const enLabel = input.paymentLabel
        .replace(/مدى/g, "Mada")
        .replace(/فيزا/g, "Visa")
        .replace(/ماستركارد/g, "Mastercard");
      return { ar: arLabel, en: enLabel };
    };

    const order: Order = {
      id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      reference,
      userId: input.userId,
      customerName: input.customerName,
      ...(input.customerNameLocalized
        ? { customerNameLocalized: input.customerNameLocalized }
        : {}),
      customerEmail: input.customerEmail,
      customerPhone: input.customerPhone,
      shippingAddress: input.shippingAddress,
      paymentMethod: input.paymentMethod,
      paymentLabel: input.paymentLabel,
      paymentLabelLocalized: resolvePaymentLabelLocalized(),
      items: hydratedOrderItems,
      subtotal: totals.subtotal,
      ...(totals.appliedCode ? { discountCode: totals.appliedCode } : {}),
      discountAmount: totals.discountAmount,
      deliveryCharge: totals.deliveryCharge,
      total: totals.grandTotal,
      status: "Pending",
      createdAt: now,
      updatedAt: now,
    };

    const deltas = getDeltas();
    for (const d of deductions) {
      deltas.variantStockByKey[getVariantKey(d.productId, d.variantId)] =
        d.nextStock;
    }
    deltas.orders = [order, ...deltas.orders];
    deltas.userCartByUserId[input.userId] = [];
    saveDeltas(deltas);

    await accountRepository.addNotification(input.userId, {
      type: "order",
      title: {
        ar: `تم تأكيد طلبك ${reference}`,
        en: `Order ${reference} placed successfully`,
      },
      message: {
        ar: "تم تسجيل طلبك وجاري مراجعته وتجهيزه للشحن.",
        en: "We received your order and are preparing your items.",
      },
    });

    return { ok: true, order };
  },

  async cancelCustomerOrder(
    orderId: string,
    userId: string,
    reason?: string
  ): Promise<CancelOrderResult> {
    const order = await this.getOrderById(orderId);
    if (!order) return { ok: false, error: "not_found" };
    if (order.userId !== userId) return { ok: false, error: "forbidden" };
    if (order.status === "Canceled") {
      return { ok: false, error: "already_canceled" };
    }
    if (order.status === "Shipping" || order.status === "Delivered") {
      return { ok: false, error: "cannot_cancel_shipped" };
    }

    const now = new Date().toISOString();
    const deltas = getDeltas();
    deltas.orderOverrides[order.id] = {
      status: "Canceled",
      rejectionReason: reason ?? "Canceled by customer before shipping",
      rejectionReasonLocalized: reason
        ? { ar: reason, en: reason }
        : {
            ar: "تم إلغاء الطلب من قبل العميل قبل الشحن",
            en: "Canceled by customer before shipping",
          },
      updatedAt: now,
    };
    saveDeltas(deltas);

    await restoreOrderVariantStock(order);

    await accountRepository.addNotification(userId, {
      type: "order",
      title: {
        ar: `تم إلغاء الطلب ${order.reference}`,
        en: `Order ${order.reference} canceled`,
      },
      message: {
        ar: "تم إلغاء الطلب وإعادة المنتجات إلى المخزون.",
        en: "Your order was canceled before shipping and items returned to stock.",
      },
    });

    return { ok: true, order: (await this.getOrderById(orderId))! };
  },

  async updateOrderStatus(
    orderId: string,
    nextStatus: OrderStatus,
    rejectionReason?: string
  ): Promise<
    | { ok: true; order: Order }
    | {
        ok: false;
        error: "not_found" | "cannot_cancel_shipped" | "cannot_reopen_canceled";
      }
  > {
    const order = await this.getOrderById(orderId);
    if (!order) return { ok: false, error: "not_found" };

    if (order.status === "Canceled" && nextStatus !== "Canceled") {
      return { ok: false, error: "cannot_reopen_canceled" };
    }

    if (
      nextStatus === "Canceled" &&
      (order.status === "Shipping" || order.status === "Delivered")
    ) {
      return { ok: false, error: "cannot_cancel_shipped" };
    }

    const deltas = getDeltas();
    deltas.orderOverrides[order.id] = {
      status: nextStatus,
      rejectionReason:
        nextStatus === "Canceled" ? rejectionReason : order.rejectionReason,
      rejectionReasonLocalized:
        nextStatus === "Canceled"
          ? rejectionReason
            ? { ar: rejectionReason, en: rejectionReason }
            : {
                ar: "تم رفض الطلب من قبل الإدارة قبل الشحن",
                en: "Rejected/canceled by Admin before shipping",
              }
          : order.rejectionReasonLocalized,
      updatedAt: new Date().toISOString(),
    };
    saveDeltas(deltas);

    if (nextStatus === "Canceled" && order.status !== "Canceled") {
      await restoreOrderVariantStock(order);
    }

    if (nextStatus !== order.status) {
      const statusAr: Record<OrderStatus, string> = {
        Pending: "قيد الانتظار",
        Processing: "جاري التجهيز",
        Shipping: "قيد الشحن",
        Delivered: "تم التوصيل",
        Canceled: "ملغي",
      };
      await accountRepository.addNotification(order.userId, {
        type: nextStatus === "Shipping" || nextStatus === "Delivered" ? "delivery" : "order",
        title: {
          ar: `تحديث حالة الطلب ${order.reference}`,
          en: `Order ${order.reference} ${nextStatus}`,
        },
        message: {
          ar: `أصبحت حالة طلبك الآن: ${statusAr[nextStatus]}.`,
          en: `Your order status is now ${nextStatus}.`,
        },
      });
    }

    return { ok: true, order: (await this.getOrderById(orderId))! };
  },

  async getSalesTimeSeries(
    timeframe: "daily" | "weekly" | "monthly",
    locale: "ar" | "en"
  ): Promise<
    Array<{
      key: string;
      label: string;
      totalRevenue: number;
      deliveredRevenue: number;
      ordersCount: number;
      unitsSold: number;
    }>
  > {
    const activeOrders = getAllOrdersInternal()
      .filter((o) => o.status !== "Canceled")
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );

    const intlLocale = locale === "ar" ? "ar-SA-u-nu-latn" : "en-SA";
    const buckets = new Map<
      string,
      {
        key: string;
        label: string;
        totalRevenue: number;
        deliveredRevenue: number;
        ordersCount: number;
        unitsSold: number;
      }
    >();

    for (const order of activeOrders) {
      const dt = new Date(order.createdAt);
      let key = "";
      let label = "";

      if (timeframe === "daily") {
        key = dt.toISOString().slice(0, 10);
        label = new Intl.DateTimeFormat(intlLocale, {
          month: "short",
          day: "numeric",
        }).format(dt);
      } else if (timeframe === "weekly") {
        const year = dt.getUTCFullYear();
        const month = dt.getUTCMonth();
        const weekOfMonth = Math.min(4, Math.floor((dt.getUTCDate() - 1) / 7) + 1);
        key = `${year}-${String(month + 1).padStart(2, "0")}-W${weekOfMonth}`;
        const monthShort = new Intl.DateTimeFormat(intlLocale, {
          month: "short",
        }).format(dt);
        label = locale === "ar" ? `${monthShort} أ${weekOfMonth}` : `${monthShort} W${weekOfMonth}`;
      } else {
        const year = dt.getUTCFullYear();
        const month = dt.getUTCMonth();
        key = `${year}-${String(month + 1).padStart(2, "0")}`;
        label = new Intl.DateTimeFormat(intlLocale, {
          month: "short",
          year: "2-digit",
        }).format(dt);
      }

      const existing = buckets.get(key) ?? {
        key,
        label,
        totalRevenue: 0,
        deliveredRevenue: 0,
        ordersCount: 0,
        unitsSold: 0,
      };
      existing.totalRevenue += order.total;
      if (order.status === "Delivered") {
        existing.deliveredRevenue += order.total;
      }
      existing.ordersCount += 1;
      existing.unitsSold += order.items.reduce((s, i) => s + i.quantity, 0);
      buckets.set(key, existing);
    }

    return Array.from(buckets.values());
  },

  async getSalesMetrics() {
    const all = getAllOrdersInternal();
    // Revenue sums ALL non-canceled orders per approved spec.
    const activeOrders = all.filter((o) => o.status !== "Canceled");

    const totalRevenue = activeOrders.reduce((s, o) => s + o.total, 0);
    const totalOrders = activeOrders.length;
    const unitsSold = activeOrders.reduce(
      (sum, o) => sum + o.items.reduce((acc, i) => acc + i.quantity, 0),
      0
    );
    const averageOrderValue =
      totalOrders > 0 ? Math.round((totalRevenue / totalOrders) * 100) / 100 : 0;

    const statusCounts: Record<OrderStatus, number> = {
      Pending: 0,
      Processing: 0,
      Shipping: 0,
      Delivered: 0,
      Canceled: 0,
    };
    for (const o of all) {
      statusCounts[o.status] += 1;
    }

    const cityMap = new Map<string, { city: string; revenue: number; orders: number }>();
    const productMap = new Map<
      string,
      {
        productId: string;
        name: { ar: string; en: string };
        brand: string;
        image: string;
        unitsSold: number;
        revenue: number;
      }
    >();

    for (const order of activeOrders) {
      const cityKey = order.shippingAddress.city || "Riyadh";
      const existingCity = cityMap.get(cityKey) ?? {
        city: cityKey,
        revenue: 0,
        orders: 0,
      };
      existingCity.revenue += order.total;
      existingCity.orders += 1;
      cityMap.set(cityKey, existingCity);

      for (const item of order.items) {
        const existingProd = productMap.get(item.productId) ?? {
          productId: item.productId,
          name: item.productName,
          brand: item.brand,
          image: item.image,
          unitsSold: 0,
          revenue: 0,
        };
        existingProd.unitsSold += item.quantity;
        existingProd.revenue += item.lineTotal;
        productMap.set(item.productId, existingProd);
      }
    }

    const topProducts = Array.from(productMap.values()).sort(
      (a, b) => b.revenue - a.revenue
    );
    const regionalSales = Array.from(cityMap.values()).sort(
      (a, b) => b.revenue - a.revenue
    );

    return {
      totalRevenue,
      totalOrders,
      allOrdersCount: all.length,
      unitsSold,
      averageOrderValue,
      statusCounts,
      regionalSales,
      topProducts,
    };
  },
};
