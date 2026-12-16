"use client";

import { create } from "zustand";
import type { HydratedCartItem } from "@/types/domain";
import { cartWishlistRepository } from "@/repositories/cart-wishlist-repository";
import { catalogRepository } from "@/repositories/catalog-repository";

interface CartState {
  items: HydratedCartItem[];
  subtotal: number;
  discountCode: string;
  activeUserId: string | null;
  hydrated: boolean;
  hydrateForUser: (userId: string | null) => Promise<void>;
  setDiscountCode: (code: string) => void;
  addItem: (
    productId: string,
    variantId: string,
    color: string,
    size: string,
    quantity?: number
  ) => Promise<{ ok: boolean; reason?: "out_of_stock" | "capped" }>;
  updateQuantity: (
    productId: string,
    variantId: string,
    quantity: number
  ) => Promise<{ ok: boolean; capped?: boolean }>;
  removeItem: (productId: string, variantId: string) => Promise<void>;
  clearCart: () => Promise<void>;
}

async function hydrateRefs(
  userId: string | null
): Promise<{ items: HydratedCartItem[]; subtotal: number }> {
  const refs = await cartWishlistRepository.getCartRefs(userId);
  const items: HydratedCartItem[] = [];
  for (const ref of refs) {
    const product = await catalogRepository.getProductById(ref.productId);
    const variant = product?.variants.find((v) => v.id === ref.variantId);
    if (!product || !variant) continue;
    const maxAvailable = Math.max(0, variant.stock);
    const safeQty =
      maxAvailable > 0 ? Math.min(ref.quantity, maxAvailable) : ref.quantity;
    items.push({
      ...ref,
      quantity: safeQty,
      product,
      variant,
      lineTotal: product.price * safeQty,
      inStock: maxAvailable >= safeQty && maxAvailable > 0,
      maxAvailable,
    });
  }
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  return { items, subtotal };
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  subtotal: 0,
  discountCode: "",
  activeUserId: null,
  hydrated: false,

  hydrateForUser: async (userId) => {
    const { items, subtotal } = await hydrateRefs(userId);
    set({ items, subtotal, activeUserId: userId, hydrated: true });
  },

  setDiscountCode: (code) => {
    set({ discountCode: code.trim().toUpperCase() });
  },

  addItem: async (productId, variantId, _color, _size, quantity = 1) => {
    const userId = get().activeUserId;
    const result = await cartWishlistRepository.addCartItem(
      userId,
      productId,
      variantId,
      quantity
    );
    if (!result.ok) {
      return { ok: false, reason: result.reason ?? "out_of_stock" };
    }
    const hydrated = await hydrateRefs(userId);
    set({ items: hydrated.items, subtotal: hydrated.subtotal });
    return { ok: true, ...(result.reason ? { reason: result.reason } : {}) };
  },

  updateQuantity: async (productId, variantId, quantity) => {
    const userId = get().activeUserId;
    const product = await catalogRepository.getProductById(productId);
    const variant = product?.variants.find((v) => v.id === variantId);
    if (!product || !variant) return { ok: false };

    if (quantity <= 0) {
      await get().removeItem(productId, variantId);
      return { ok: true };
    }

    const capped = quantity > variant.stock;
    const nextQty = Math.max(1, Math.min(quantity, Math.max(1, variant.stock)));
    const refs = await cartWishlistRepository.getCartRefs(userId);
    const nextRefs = refs.map((item) =>
      item.productId === productId && item.variantId === variantId
        ? { ...item, quantity: nextQty }
        : item
    );
    await cartWishlistRepository.saveCartRefs(userId, nextRefs);
    const hydrated = await hydrateRefs(userId);
    set({ items: hydrated.items, subtotal: hydrated.subtotal });
    return { ok: true, capped };
  },

  removeItem: async (productId, variantId) => {
    const userId = get().activeUserId;
    const refs = await cartWishlistRepository.getCartRefs(userId);
    const nextRefs = refs.filter(
      (item) => !(item.productId === productId && item.variantId === variantId)
    );
    await cartWishlistRepository.saveCartRefs(userId, nextRefs);
    const hydrated = await hydrateRefs(userId);
    set({ items: hydrated.items, subtotal: hydrated.subtotal });
  },

  clearCart: async () => {
    const userId = get().activeUserId;
    await cartWishlistRepository.saveCartRefs(userId, []);
    set({ items: [], subtotal: 0, discountCode: "" });
  },
}));
