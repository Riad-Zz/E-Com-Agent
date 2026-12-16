import type {
  Address,
  CartItemRef,
  Locale,
  LocalizedText,
  NotificationItem,
  Order,
  OrderStatus,
  Product,
  Review,
  SavedCard,
  User,
  UserRole,
  UserSettings,
} from "@/types/domain";

export const STORAGE_KEYS = {
  locale: "uneed_locale",
  guestWishlist: "uneed_guest_wishlist_ids",
  guestCart: "uneed_guest_cart_items",
  session: "uneed_session",
  deltas: "uneed_deltas",
} as const;

export interface UneedDeltas {
  variantStockByKey: Record<string, number>;
  addedProducts: Product[];
  orders: Order[];
  orderOverrides: Record<
    string,
    {
      status: OrderStatus;
      rejectionReason?: string;
      rejectionReasonLocalized?: LocalizedText;
      updatedAt: string;
    }
  >;
  userOverrides: Record<
    string,
    {
      role?: UserRole;
      restricted?: boolean;
      password?: string;
      firstName?: string;
      firstNameLocalized?: LocalizedText;
      lastName?: string;
      lastNameLocalized?: LocalizedText;
      phone?: string;
      addressSummary?: string;
      addressSummaryLocalized?: LocalizedText;
      settings?: Partial<UserSettings>;
    }
  >;
  registeredUsers: User[];
  userCartByUserId: Record<string, CartItemRef[]>;
  userWishlistByUserId: Record<string, string[]>;
  addressesByUserId: Record<string, Address[]>;
  cardsByUserId: Record<string, SavedCard[]>;
  reviewsByProductId: Record<string, Review[]>;
  notificationsByUserId: Record<string, NotificationItem[]>;
}

const DEFAULT_DELTAS: UneedDeltas = {
  variantStockByKey: {},
  addedProducts: [],
  orders: [],
  orderOverrides: {},
  userOverrides: {},
  registeredUsers: [],
  userCartByUserId: {
    "user-sara": [
      {
        productId: "prod-06",
        variantId: "v-06-bk-m",
        color: "Black",
        size: "M",
        quantity: 1,
      },
    ],
  },
  userWishlistByUserId: {
    "user-sara": ["prod-01", "prod-09"],
  },
  addressesByUserId: {},
  cardsByUserId: {},
  reviewsByProductId: {},
  notificationsByUserId: {},
};

export function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function readJsonStorage<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJsonStorage<T>(key: string, value: T): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors cleanly in restricted environments.
  }
}

export function isPlainObject(
  value: unknown
): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asPlainRecord<T extends Record<string, unknown>>(
  value: unknown,
  fallback: T
): T {
  return isPlainObject(value) ? ({ ...fallback, ...value } as T) : { ...fallback };
}

export function getDeltas(): UneedDeltas {
  const raw = readJsonStorage<unknown>(STORAGE_KEYS.deltas, {});
  if (!isPlainObject(raw)) {
    return {
      ...DEFAULT_DELTAS,
      variantStockByKey: { ...DEFAULT_DELTAS.variantStockByKey },
      userCartByUserId: { ...DEFAULT_DELTAS.userCartByUserId },
      userWishlistByUserId: { ...DEFAULT_DELTAS.userWishlistByUserId },
    };
  }
  return {
    variantStockByKey: asPlainRecord(
      raw.variantStockByKey,
      DEFAULT_DELTAS.variantStockByKey
    ),
    addedProducts: Array.isArray(raw.addedProducts)
      ? (raw.addedProducts as Product[])
      : [],
    orders: Array.isArray(raw.orders) ? (raw.orders as Order[]) : [],
    orderOverrides: asPlainRecord(
      raw.orderOverrides,
      DEFAULT_DELTAS.orderOverrides
    ),
    userOverrides: asPlainRecord(raw.userOverrides, DEFAULT_DELTAS.userOverrides),
    registeredUsers: Array.isArray(raw.registeredUsers)
      ? (raw.registeredUsers as User[])
      : [],
    userCartByUserId: asPlainRecord(
      raw.userCartByUserId,
      DEFAULT_DELTAS.userCartByUserId
    ),
    userWishlistByUserId: asPlainRecord(
      raw.userWishlistByUserId,
      DEFAULT_DELTAS.userWishlistByUserId
    ),
    addressesByUserId: asPlainRecord(
      raw.addressesByUserId,
      DEFAULT_DELTAS.addressesByUserId
    ),
    cardsByUserId: asPlainRecord(raw.cardsByUserId, DEFAULT_DELTAS.cardsByUserId),
    reviewsByProductId: asPlainRecord(
      raw.reviewsByProductId,
      DEFAULT_DELTAS.reviewsByProductId
    ),
    notificationsByUserId: asPlainRecord(
      raw.notificationsByUserId,
      DEFAULT_DELTAS.notificationsByUserId
    ),
  };
}

export function saveDeltas(next: UneedDeltas): void {
  writeJsonStorage(STORAGE_KEYS.deltas, next);
}

export function parseLocale(value: string | undefined | null): Locale {
  return value === "en" ? "en" : "ar";
}

export function persistLocalePreference(locale: Locale): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.locale, locale);
  } catch {
    // ignore
  }
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  document.cookie = `${STORAGE_KEYS.locale}=${locale}; path=/; max-age=31536000; SameSite=Lax`;
}
