import type { CartItemRef } from "@/types/domain";
import { apiFetch } from "@/lib/api-client";
import {
  getDeltas,
  readJsonStorage,
  saveDeltas,
  STORAGE_KEYS,
  writeJsonStorage,
} from "@/lib/storage";
import { catalogRepository } from "./catalog-repository";

interface CartApiResponse {
  cartKey: string;
  items: CartItemRef[];
}

interface AddCartItemApiResponse {
  ok: boolean;
  reason?: "out_of_stock" | "capped" | null;
  items: CartItemRef[];
}

interface MergeCartApiResponse {
  items: CartItemRef[];
  adjustedItems: string[];
}

async function sanitizeCartRefs(raw: unknown): Promise<CartItemRef[]> {
  if (!Array.isArray(raw)) return [];
  const valid: CartItemRef[] = [];

  for (const entry of raw) {
    if (
      !entry ||
      typeof entry !== "object" ||
      typeof (entry as CartItemRef).productId !== "string" ||
      typeof (entry as CartItemRef).variantId !== "string"
    ) {
      continue;
    }
    const item = entry as CartItemRef;
    const product = await catalogRepository.getProductById(item.productId);
    const variant = product?.variants.find((v) => v.id === item.variantId);
    if (!product || !variant) continue;

    const quantity = Math.max(1, Math.floor(Number(item.quantity) || 1));
    valid.push({
      productId: product.id,
      variantId: variant.id,
      color: variant.color,
      size: variant.size,
      quantity,
    });
  }

  return valid;
}

async function sanitizeWishlistIds(raw: unknown): Promise<string[]> {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const valid: string[] = [];

  for (const id of raw) {
    if (typeof id !== "string" || seen.has(id)) continue;
    const product = await catalogRepository.getProductById(id);
    if (!product) continue;
    seen.add(id);
    valid.push(id);
  }
  return valid;
}

export const cartWishlistRepository = {
  async getCartRefs(userId: string | null): Promise<CartItemRef[]> {
    if (!userId) {
      const raw = readJsonStorage<unknown>(STORAGE_KEYS.guestCart, []);
      const cleaned = await sanitizeCartRefs(raw);
      if (Array.isArray(raw) && cleaned.length !== raw.length) {
        writeJsonStorage(STORAGE_KEYS.guestCart, cleaned);
      }
      return cleaned;
    }

    const res = await apiFetch<CartApiResponse>(
      `/api/cart/${encodeURIComponent(userId)}`
    );
    return res.items;
  },

  async saveCartRefs(
    userId: string | null,
    items: CartItemRef[]
  ): Promise<void> {
    const minimal: CartItemRef[] = items.map((item) => ({
      productId: item.productId,
      variantId: item.variantId,
      color: item.color,
      size: item.size,
      quantity: Math.max(1, Math.floor(item.quantity)),
    }));

    if (!userId) {
      writeJsonStorage(STORAGE_KEYS.guestCart, minimal);
      return;
    }

    await apiFetch<CartApiResponse>(
      `/api/cart/${encodeURIComponent(userId)}`,
      {
        method: "PUT",
        body: JSON.stringify({ items: minimal }),
      }
    );
  },

  async addCartItem(
    userId: string | null,
    productId: string,
    variantId: string,
    quantity = 1
  ): Promise<{ ok: boolean; reason?: "out_of_stock" | "capped"; items: CartItemRef[] }> {
    if (!userId) {
      const product = await catalogRepository.getProductById(productId);
      const variant = product?.variants.find((v) => v.id === variantId);
      if (!product || !variant || variant.stock <= 0) {
        const current = await this.getCartRefs(null);
        return { ok: false, reason: "out_of_stock", items: current };
      }

      const refs = await this.getCartRefs(null);
      const idx = refs.findIndex(
        (i) => i.productId === productId && i.variantId === variantId
      );
      const currentQty = idx >= 0 ? refs[idx].quantity : 0;
      const targetQty = currentQty + quantity;
      const capped = targetQty > variant.stock;
      const nextQty = Math.min(targetQty, variant.stock);

      const nextRefs = [...refs];
      const entry: CartItemRef = {
        productId: product.id,
        variantId: variant.id,
        color: variant.color,
        size: variant.size,
        quantity: nextQty,
      };
      if (idx >= 0) {
        nextRefs[idx] = entry;
      } else {
        nextRefs.push(entry);
      }

      await this.saveCartRefs(null, nextRefs);
      return {
        ok: true,
        ...(capped ? { reason: "capped" } : {}),
        items: nextRefs,
      };
    }

    const res = await apiFetch<AddCartItemApiResponse>(
      `/api/cart/${encodeURIComponent(userId)}/items`,
      {
        method: "POST",
        body: JSON.stringify({
          productId,
          variantId,
          quantity: Math.max(1, Math.floor(quantity)),
        }),
      }
    );
    return {
      ok: res.ok,
      ...(res.reason ? { reason: res.reason } : {}),
      items: res.items,
    };
  },

  async getWishlistIds(userId: string | null): Promise<string[]> {
    if (!userId) {
      const raw = readJsonStorage<unknown>(STORAGE_KEYS.guestWishlist, []);
      const cleaned = await sanitizeWishlistIds(raw);
      if (Array.isArray(raw) && cleaned.length !== raw.length) {
        writeJsonStorage(STORAGE_KEYS.guestWishlist, cleaned);
      }
      return cleaned;
    }
    const deltas = getDeltas();
    const raw = deltas.userWishlistByUserId[userId] ?? [];
    return sanitizeWishlistIds(raw);
  },

  async saveWishlistIds(userId: string | null, ids: string[]): Promise<void> {
    const unique = Array.from(new Set(ids.filter((id) => typeof id === "string")));
    if (!userId) {
      writeJsonStorage(STORAGE_KEYS.guestWishlist, unique);
      return;
    }
    const deltas = getDeltas();
    deltas.userWishlistByUserId[userId] = unique;
    saveDeltas(deltas);
  },

  async mergeGuestIntoUser(
    userId: string
  ): Promise<{ adjustedItems: string[] }> {
    const guestCart = await this.getCartRefs(null);
    const guestWishlist = await this.getWishlistIds(null);
    const userWishlist = await this.getWishlistIds(userId);

    const res = await apiFetch<MergeCartApiResponse>(
      `/api/cart/${encodeURIComponent(userId)}/merge`,
      {
        method: "POST",
        body: JSON.stringify({ items: guestCart }),
      }
    );

    await this.saveWishlistIds(userId, [...userWishlist, ...guestWishlist]);
    await this.saveCartRefs(null, []);
    await this.saveWishlistIds(null, []);

    return { adjustedItems: res.adjustedItems };
  },
};
