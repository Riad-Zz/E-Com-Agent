export type Locale = "ar" | "en";
export type UserRole = "User" | "Admin";
export type OrderStatus =
  | "Pending"
  | "Processing"
  | "Shipping"
  | "Delivered"
  | "Canceled";
export type PaymentMethodType = "card" | "apple_pay" | "google_pay" | "cod";

export interface LocalizedText {
  ar: string;
  en: string;
}

export interface ProductVariant {
  id: string;
  color: string;
  colorName: LocalizedText;
  colorHex: string;
  size: string;
  stock: number;
}

export interface Product {
  id: string;
  slug: string;
  brand: string;
  name: LocalizedText;
  description: LocalizedText;
  additionalInfo: LocalizedText;
  categoryId: string;
  subcategorySlug?: string;
  price: number;
  originalPrice?: number;
  images: string[];
  tags: string[];
  rating: number;
  reviewCount: number;
  isFeatured?: boolean;
  isDeal?: boolean;
  dealEndsAt?: string;
  variants: ProductVariant[];
  createdAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: LocalizedText;
  image: string;
  group:
    | "Men"
    | "Women"
    | "Kids"
    | "Bags"
    | "Belts"
    | "Wallets"
    | "Watches"
    | "Accessories"
    | "Winter Wear";
  subcategories: Array<{ slug: string; name: LocalizedText }>;
}

export interface CartItemRef {
  productId: string;
  variantId: string;
  color: string;
  size: string;
  quantity: number;
}

export interface HydratedCartItem extends CartItemRef {
  product: Product;
  variant: ProductVariant;
  lineTotal: number;
  inStock: boolean;
  maxAvailable: number;
}

export interface OrderItem {
  productId: string;
  variantId: string;
  productName: LocalizedText;
  brand: string;
  image: string;
  color: string;
  size: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Address {
  id: string;
  userId: string;
  fullName: string;
  fullNameLocalized?: LocalizedText;
  phone: string;
  building: string;
  buildingLocalized?: LocalizedText;
  street: string;
  streetLocalized?: LocalizedText;
  city: string;
  postalCode: string;
  region: string;
  isDefault: boolean;
}

export interface SavedCard {
  id: string;
  userId: string;
  brand: "Visa" | "Mastercard" | "Mada";
  last4: string;
  holderName: string;
  expiry: string;
}

export interface Order {
  id: string;
  reference: string;
  userId: string;
  customerName: string;
  customerNameLocalized?: LocalizedText;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: Omit<Address, "id" | "userId" | "isDefault">;
  paymentMethod: PaymentMethodType;
  paymentLabel: string;
  paymentLabelLocalized?: LocalizedText;
  items: OrderItem[];
  subtotal: number;
  discountCode?: string;
  discountAmount: number;
  deliveryCharge: number;
  total: number;
  status: OrderStatus;
  rejectionReason?: string;
  rejectionReasonLocalized?: LocalizedText;
  createdAt: string;
  updatedAt: string;
}

export interface UserSettings {
  language: Locale;
  appearance: "light";
  twoFactorEnabled: boolean;
  pushNotifications: boolean;
  desktopNotifications: boolean;
  emailNotifications: boolean;
}

export interface User {
  id: string;
  firstName: string;
  firstNameLocalized?: LocalizedText;
  lastName: string;
  lastNameLocalized?: LocalizedText;
  email: string;
  phone: string;
  avatar?: string;
  addressSummary?: string;
  addressSummaryLocalized?: LocalizedText;
  role: UserRole;
  restricted: boolean;
  password: string;
  settings: UserSettings;
  createdAt: string;
}

export interface Review {
  id: string;
  productId: string;
  userId?: string;
  authorName: string;
  authorNameLocalized?: LocalizedText;
  authorEmail: string;
  avatar?: string;
  rating: number;
  title: string;
  titleLocalized?: LocalizedText;
  comment: string;
  commentLocalized?: LocalizedText;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: "profile" | "order" | "delivery" | "review" | "security";
  title: LocalizedText;
  message: LocalizedText;
  timeLabel: LocalizedText;
  read: boolean;
  createdAt: string;
}

export interface CouponConfig {
  code: string;
  type: "fixed" | "percent";
  value: number;
  minSubtotal: number;
}

export interface StoreConfig {
  currency: "SAR";
  deliveryCharge: number;
  freeShippingThreshold: number;
  coupons: CouponConfig[];
  dealBannerEndsAt: string;
}
