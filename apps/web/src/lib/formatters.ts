import storeConfigSeed from "@/data/store-config.json";
import type {
  Address,
  Locale,
  LocalizedText,
  Order,
  Product,
  ProductVariant,
  Review,
  SavedCard,
  StoreConfig,
  User,
  UserRole,
} from "@/types/domain";

export function formatPrice(amount: number, locale: Locale): string {
  const intlLocale = locale === "ar" ? "ar-SA-u-nu-latn" : "en-SA";
  return new Intl.NumberFormat(intlLocale, {
    style: "currency",
    currency: "SAR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatNumber(value: number, locale: Locale): string {
  const intlLocale = locale === "ar" ? "ar-SA-u-nu-latn" : "en-SA";
  return new Intl.NumberFormat(intlLocale).format(value);
}

export function formatDate(isoDate: string, locale: Locale): string {
  const intlLocale = locale === "ar" ? "ar-SA-u-nu-latn" : "en-SA";
  return new Intl.DateTimeFormat(intlLocale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(isoDate));
}

export function getProductTotalStock(product: Product): number {
  return product.variants.reduce((sum, v) => sum + Math.max(0, v.stock), 0);
}

export function getVariantKey(productId: string, variantId: string): string {
  return `${productId}::${variantId}`;
}

export function findVariant(
  product: Product,
  color: string,
  size: string
): ProductVariant | undefined {
  return product.variants.find(
    (v) =>
      v.color.toLowerCase() === color.toLowerCase() &&
      v.size.toLowerCase() === size.toLowerCase()
  );
}

export function getDefaultInStockVariant(
  product: Product
): ProductVariant | undefined {
  return product.variants.find((v) => v.stock > 0) ?? product.variants[0];
}

export interface OrderTotalCalculation {
  subtotal: number;
  appliedCode: string | null;
  discountAmount: number;
  deliveryCharge: number;
  grandTotal: number;
  couponError: "invalid" | "min_subtotal" | null;
}

export function computeOrderTotals(
  subtotal: number,
  rawPromoCode?: string
): OrderTotalCalculation {
  const safeSubtotal = Math.max(0, Math.round(subtotal * 100) / 100);
  if (safeSubtotal <= 0) {
    return {
      subtotal: 0,
      appliedCode: null,
      discountAmount: 0,
      deliveryCharge: 0,
      grandTotal: 0,
      couponError: null,
    };
  }

  const config = storeConfigSeed as StoreConfig;
  const code = rawPromoCode?.trim().toUpperCase() ?? "";
  let appliedCode: string | null = null;
  let discountAmount = 0;
  let couponError: "invalid" | "min_subtotal" | null = null;

  if (code) {
    const coupon = config.coupons.find(
      (c) => c.code.toUpperCase() === code
    );
    if (!coupon) {
      couponError = "invalid";
    } else if (safeSubtotal < coupon.minSubtotal) {
      couponError = "min_subtotal";
    } else {
      appliedCode = coupon.code;
      const rawDiscount =
        coupon.type === "fixed"
          ? coupon.value
          : safeSubtotal * (coupon.value / 100);
      discountAmount = Math.min(
        safeSubtotal,
        Math.round(rawDiscount * 100) / 100
      );
    }
  }

  const afterDiscount = Math.max(0, safeSubtotal - discountAmount);
  const deliveryCharge =
    afterDiscount >= config.freeShippingThreshold ? 0 : config.deliveryCharge;
  const grandTotal =
    Math.round((afterDiscount + deliveryCharge) * 100) / 100;

  return {
    subtotal: safeSubtotal,
    appliedCode,
    discountAmount,
    deliveryCharge,
    grandTotal,
    couponError,
  };
}

const SAUDI_CITY_NAMES: Record<string, LocalizedText> = {
  Riyadh: { ar: "الرياض", en: "Riyadh" },
  Jeddah: { ar: "جدة", en: "Jeddah" },
  Dammam: { ar: "الدمام", en: "Dammam" },
  Makkah: { ar: "مكة المكرمة", en: "Makkah" },
  Khobar: { ar: "الخبر", en: "Khobar" },
  Madinah: { ar: "المدينة المنورة", en: "Madinah" },
};

const SAUDI_REGION_NAMES: Record<string, LocalizedText> = {
  "Riyadh Region": { ar: "منطقة الرياض", en: "Riyadh Region" },
  "Makkah Region": { ar: "منطقة مكة المكرمة", en: "Makkah Region" },
  "Eastern Province": { ar: "المنطقة الشرقية", en: "Eastern Province" },
  "Madinah Region": { ar: "منطقة المدينة المنورة", en: "Madinah Region" },
};

const COLOR_LABELS: Record<string, LocalizedText> = {
  Red: { ar: "أحمر", en: "Red" },
  Blue: { ar: "أزرق", en: "Blue" },
  Orange: { ar: "برتقالي", en: "Orange" },
  Black: { ar: "أسود", en: "Black" },
  Green: { ar: "أخضر", en: "Green" },
  Yellow: { ar: "أصفر", en: "Yellow" },
};

const CARD_BRAND_LABELS: Record<SavedCard["brand"], LocalizedText> = {
  Mada: { ar: "مدى", en: "Mada" },
  Visa: { ar: "فيزا", en: "Visa" },
  Mastercard: { ar: "ماستركارد", en: "Mastercard" },
};

export function formatSaudiCity(city: string, locale: Locale): string {
  return SAUDI_CITY_NAMES[city]?.[locale] ?? city;
}

export function formatSaudiRegion(region: string, locale: Locale): string {
  return SAUDI_REGION_NAMES[region]?.[locale] ?? region;
}

export function formatUserRole(role: UserRole, locale: Locale): string {
  if (locale === "ar") {
    return role === "Admin" ? "مدير" : "مستخدم";
  }
  return role;
}

export function formatCardBrand(
  brand: SavedCard["brand"],
  locale: Locale
): string {
  return CARD_BRAND_LABELS[brand]?.[locale] ?? brand;
}

export function formatColorLabel(color: string, locale: Locale): string {
  const entry = Object.entries(COLOR_LABELS).find(
    ([key]) => key.toLowerCase() === color.trim().toLowerCase()
  );
  return entry ? entry[1][locale] : color;
}

export function getUserFirstName(
  user: Pick<User, "firstName" | "firstNameLocalized">,
  locale: Locale
): string {
  return user.firstNameLocalized?.[locale] ?? user.firstName;
}

export function getUserLastName(
  user: Pick<User, "lastName" | "lastNameLocalized">,
  locale: Locale
): string {
  return user.lastNameLocalized?.[locale] ?? user.lastName;
}

export function getUserFullName(
  user: Pick<
    User,
    "firstName" | "lastName" | "firstNameLocalized" | "lastNameLocalized"
  >,
  locale: Locale
): string {
  return `${getUserFirstName(user, locale)} ${getUserLastName(user, locale)}`.trim();
}

export function getUserFullNameLocalized(
  user: Pick<
    User,
    "firstName" | "lastName" | "firstNameLocalized" | "lastNameLocalized"
  >
): LocalizedText {
  return {
    ar: getUserFullName(user, "ar"),
    en: getUserFullName(user, "en"),
  };
}

export function getUserAddressSummary(
  user: Pick<User, "addressSummary" | "addressSummaryLocalized">,
  locale: Locale
): string {
  return user.addressSummaryLocalized?.[locale] ?? user.addressSummary ?? "";
}

export function getAddressFullName(
  address: Pick<Address, "fullName" | "fullNameLocalized">,
  locale: Locale
): string {
  return address.fullNameLocalized?.[locale] ?? address.fullName;
}

export function getAddressBuilding(
  address: Pick<Address, "building" | "buildingLocalized">,
  locale: Locale
): string {
  return address.buildingLocalized?.[locale] ?? address.building;
}

export function getAddressStreet(
  address: Pick<Address, "street" | "streetLocalized">,
  locale: Locale
): string {
  return address.streetLocalized?.[locale] ?? address.street;
}

export function getOrderCustomerName(
  order: Pick<Order, "customerName" | "customerNameLocalized">,
  locale: Locale
): string {
  return order.customerNameLocalized?.[locale] ?? order.customerName;
}

export function getOrderPaymentLabel(
  order: Pick<Order, "paymentLabel" | "paymentLabelLocalized" | "paymentMethod">,
  locale: Locale
): string {
  if (order.paymentLabelLocalized?.[locale]) {
    return order.paymentLabelLocalized[locale];
  }
  if (order.paymentMethod === "cod") {
    return locale === "ar" ? "الدفع عند الاستلام" : "Cash on Delivery";
  }
  if (order.paymentMethod === "apple_pay") return "Apple Pay";
  if (order.paymentMethod === "google_pay") return "Google Pay";
  const label = order.paymentLabel;
  if (locale === "ar") {
    return label
      .replace(/\bMada\b/g, "مدى")
      .replace(/\bVisa\b/g, "فيزا")
      .replace(/\bMastercard\b/g, "ماستركارد");
  }
  return label
    .replace(/مدى/g, "Mada")
    .replace(/فيزا/g, "Visa")
    .replace(/ماستركارد/g, "Mastercard");
}

export function getOrderRejectionReason(
  order: Pick<Order, "rejectionReason" | "rejectionReasonLocalized">,
  locale: Locale
): string {
  return order.rejectionReasonLocalized?.[locale] ?? order.rejectionReason ?? "";
}

export function getReviewAuthorName(
  review: Pick<Review, "authorName" | "authorNameLocalized">,
  locale: Locale
): string {
  return review.authorNameLocalized?.[locale] ?? review.authorName;
}

export function getReviewTitle(
  review: Pick<Review, "title" | "titleLocalized">,
  locale: Locale
): string {
  return review.titleLocalized?.[locale] ?? review.title;
}

export function getReviewComment(
  review: Pick<Review, "comment" | "commentLocalized">,
  locale: Locale
): string {
  return review.commentLocalized?.[locale] ?? review.comment;
}
