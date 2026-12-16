"use client";

import { create } from "zustand";
import type { Product } from "@/types/domain";
import { cartWishlistRepository } from "@/repositories/cart-wishlist-repository";
import { catalogRepository } from "@/repositories/catalog-repository";

interface WishlistState {
  productIds: string[];
  products: Product[];
  activeUserId: string | null;
  hydrated: boolean;
  hydrateForUser: (userId: string | null) => Promise<void>;
  toggleWishlist: (productId: string) => Promise<{ saved: boolean }>;
  removeWishlist: (productId: string) => Promise<void>;
  hasProduct: (productId: string) => boolean;
}

async function resolveProducts(ids: string[]): Promise<Product[]> {
  const result: Product[] = [];
  for (const id of ids) {
    const product = await catalogRepository.getProductById(id);
    if (product) result.push(product);
  }
  return result;
}

export const useWishlistStore = create<WishlistState>((set, get) => ({
  productIds: [],
  products: [],
  activeUserId: null,
  hydrated: false,

  hydrateForUser: async (userId) => {
    const ids = await cartWishlistRepository.getWishlistIds(userId);
    const products = await resolveProducts(ids);
    set({
      productIds: ids,
      products,
      activeUserId: userId,
      hydrated: true,
    });
  },

  toggleWishlist: async (productId) => {
    const userId = get().activeUserId;
    const ids = await cartWishlistRepository.getWishlistIds(userId);
    const exists = ids.includes(productId);
    const nextIds = exists
      ? ids.filter((id) => id !== productId)
      : [...ids, productId];
    await cartWishlistRepository.saveWishlistIds(userId, nextIds);
    const products = await resolveProducts(nextIds);
    set({ productIds: nextIds, products });
    return { saved: !exists };
  },

  removeWishlist: async (productId) => {
    const userId = get().activeUserId;
    const ids = await cartWishlistRepository.getWishlistIds(userId);
    const nextIds = ids.filter((id) => id !== productId);
    await cartWishlistRepository.saveWishlistIds(userId, nextIds);
    const products = await resolveProducts(nextIds);
    set({ productIds: nextIds, products });
  },

  hasProduct: (productId) => get().productIds.includes(productId),
}));
