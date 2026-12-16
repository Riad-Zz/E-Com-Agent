import "@testing-library/jest-dom/vitest";
import { beforeEach } from "vitest";
import productsSeed from "@/data/products.json";
import categoriesSeed from "@/data/categories.json";
import reviewsSeed from "@/data/reviews.json";
import storeConfigSeed from "@/data/store-config.json";
import type { CartItemRef, Product, Review } from "@/types/domain";
import { applyProductFilters } from "@/repositories/catalog-repository";

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = ResizeObserverMock as unknown as typeof ResizeObserver;
}

if (typeof window !== "undefined" && typeof window.matchMedia !== "function") {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
}

let testProducts: Product[] = [];
let testReviews: Review[] = [];
let testCarts: Record<string, CartItemRef[]> = {};

function resetTestCatalog() {
  testProducts = structuredClone(productsSeed) as Product[];
  testReviews = structuredClone(reviewsSeed) as Review[];
  testCarts = {
    "user-sara": [
      {
        productId: "prod-06",
        variantId: "v-06-bk-m",
        color: "Black",
        size: "M",
        quantity: 1,
      },
    ],
  };
}

resetTestCatalog();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function testApiFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const rawUrl =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url;
  const parsed = new URL(rawUrl, "http://127.0.0.1:8000");
  const method = (init?.method ?? "GET").toUpperCase();
  const path = parsed.pathname;

  if (path === "/api/categories" && method === "GET") {
    return jsonResponse({ total: categoriesSeed.length, items: categoriesSeed });
  }

  if (path === "/api/store-config" && method === "GET") {
    return jsonResponse(storeConfigSeed);
  }

  if (path === "/api/products" && method === "GET") {
    const sp = parsed.searchParams;
    const sortRaw = sp.get("sort_by");
    const sort =
      sortRaw === "price_asc" || sortRaw === "price-asc"
        ? "price-asc"
        : sortRaw === "price_desc" || sortRaw === "price-desc"
          ? "price-desc"
          : sortRaw === "rating"
            ? "rating"
            : "latest";

    const filtered = applyProductFilters(testProducts, {
      query: sp.get("q") ?? undefined,
      categorySlug: sp.get("category") ?? undefined,
      subcategorySlug: sp.get("subcategory") ?? undefined,
      minPrice: sp.has("min_price") ? Number(sp.get("min_price")) : undefined,
      maxPrice: sp.has("max_price") ? Number(sp.get("max_price")) : undefined,
      color: sp.get("color") ?? undefined,
      size: sp.get("size") ?? undefined,
      inStockOnly: sp.get("in_stock") === "true",
      isFeatured: sp.get("is_featured") === "true",
      isDeal: sp.get("is_deal") === "true",
      sort,
    });
    const offset = sp.has("offset") ? Number(sp.get("offset")) : 0;
    const limit = sp.has("limit") ? Number(sp.get("limit")) : undefined;
    const sliced = filtered.slice(
      offset,
      typeof limit === "number" ? offset + limit : undefined
    );
    return jsonResponse({ total: filtered.length, items: sliced });
  }

  if (path === "/api/products" && method === "POST") {
    const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
    const id = `prod-${Date.now()}`;
    const name = body.name as Product["name"];
    const slugBase = name.en
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const variants = (
      body.variants as Array<Omit<Product["variants"][number], "id"> & { id?: string }>
    ).map((v, idx) => ({
      ...v,
      id: v.id ?? `v-${id}-${idx + 1}`,
    }));
    const created: Product = {
      id,
      slug: `${slugBase || "product"}-${id.slice(-4)}`,
      brand: String(body.brand ?? ""),
      name,
      description: body.description as Product["description"],
      additionalInfo: (body.additionalInfo ?? body.description) as Product["additionalInfo"],
      categoryId: String(body.categoryId ?? "women"),
      subcategorySlug: body.subcategorySlug as string | undefined,
      price: Number(body.price ?? 0),
      originalPrice:
        typeof body.originalPrice === "number" ? body.originalPrice : undefined,
      images: Array.isArray(body.images) ? (body.images as string[]) : [],
      tags: Array.isArray(body.tags) ? (body.tags as string[]) : [],
      rating: 5.0,
      reviewCount: 0,
      isFeatured: Boolean(body.isFeatured),
      isDeal: Boolean(body.isDeal),
      variants,
      createdAt: new Date().toISOString(),
    };
    testProducts = [created, ...testProducts];
    return jsonResponse(created, 201);
  }

  const reviewMatch = path.match(/^\/api\/products\/([^/]+)\/reviews$/);
  if (reviewMatch) {
    const productId = decodeURIComponent(reviewMatch[1]);
    if (method === "GET") {
      const items = testReviews.filter((r) => r.productId === productId);
      return jsonResponse({ total: items.length, items });
    }
    if (method === "POST") {
      const body = JSON.parse(String(init?.body ?? "{}")) as Omit<
        Review,
        "id" | "productId" | "createdAt"
      >;
      const created: Review = {
        ...body,
        id: `rev-${Date.now()}`,
        productId,
        createdAt: new Date().toISOString(),
      };
      testReviews = [created, ...testReviews];
      return jsonResponse(created, 201);
    }
  }

  const cartMergeMatch = path.match(/^\/api\/cart\/([^/]+)\/merge$/);
  if (cartMergeMatch && method === "POST") {
    const targetKey = decodeURIComponent(cartMergeMatch[1]);
    const body = JSON.parse(String(init?.body ?? "{}")) as {
      items?: CartItemRef[];
    };
    const guestItems = body.items ?? [];
    const userItems = testCarts[targetKey] ?? [];
    const mergedMap = new Map<string, CartItemRef>();
    const adjustedItems: string[] = [];

    for (const item of [...userItems, ...guestItems]) {
      const prod = testProducts.find((p) => p.id === item.productId);
      const variant = prod?.variants.find((v) => v.id === item.variantId);
      if (!prod || !variant) continue;
      const key = `${prod.id}::${variant.id}`;
      const existing = mergedMap.get(key);
      const combined = (existing?.quantity ?? 0) + item.quantity;
      const capped = variant.stock > 0 ? Math.min(combined, variant.stock) : 0;
      if (combined > variant.stock) adjustedItems.push(prod.id);
      if (capped > 0) {
        mergedMap.set(key, {
          productId: prod.id,
          variantId: variant.id,
          color: variant.color,
          size: variant.size,
          quantity: capped,
        });
      }
    }
    const items = Array.from(mergedMap.values());
    testCarts[targetKey] = items;
    return jsonResponse({
      items,
      adjustedItems: Array.from(new Set(adjustedItems)),
    });
  }

  const cartItemsMatch = path.match(/^\/api\/cart\/([^/]+)\/items$/);
  if (cartItemsMatch && method === "POST") {
    const cartKey = decodeURIComponent(cartItemsMatch[1]);
    const body = JSON.parse(String(init?.body ?? "{}")) as {
      productId: string;
      variantId: string;
      quantity?: number;
    };
    const prod = testProducts.find((p) => p.id === body.productId);
    if (!prod) return jsonResponse({ detail: "Product not found." }, 404);
    const variant = prod.variants.find((v) => v.id === body.variantId);
    if (!variant) return jsonResponse({ detail: "Selected product variant was not found." }, 400);
    const current = [...(testCarts[cartKey] ?? [])];
    if (variant.stock <= 0) {
      return jsonResponse({ ok: false, reason: "out_of_stock", items: current });
    }
    const idx = current.findIndex(
      (i) => i.productId === prod.id && i.variantId === variant.id
    );
    const existingQty = idx >= 0 ? current[idx].quantity : 0;
    const targetQty = existingQty + (body.quantity ?? 1);
    const capped = targetQty > variant.stock;
    const nextQty = Math.min(targetQty, variant.stock);
    const entry: CartItemRef = {
      productId: prod.id,
      variantId: variant.id,
      color: variant.color,
      size: variant.size,
      quantity: nextQty,
    };
    if (idx >= 0) current[idx] = entry;
    else current.push(entry);
    testCarts[cartKey] = current;
    return jsonResponse({
      ok: true,
      reason: capped ? "capped" : null,
      items: current,
    });
  }

  const cartMatch = path.match(/^\/api\/cart\/([^/]+)$/);
  if (cartMatch) {
    const cartKey = decodeURIComponent(cartMatch[1]);
    if (method === "GET") {
      return jsonResponse({ cartKey, items: testCarts[cartKey] ?? [] });
    }
    if (method === "PUT") {
      const body = JSON.parse(String(init?.body ?? "{}")) as {
        items?: CartItemRef[];
      };
      testCarts[cartKey] = body.items ?? [];
      return jsonResponse({ cartKey, items: testCarts[cartKey] });
    }
    if (method === "DELETE") {
      testCarts[cartKey] = [];
      return jsonResponse({ cartKey, items: [] });
    }
  }

  const productMatch = path.match(/^\/api\/products\/([^/]+)$/);
  if (productMatch) {
    const key = decodeURIComponent(productMatch[1]).toLowerCase();
    const idx = testProducts.findIndex(
      (p) => p.id.toLowerCase() === key || p.slug.toLowerCase() === key
    );
    if (idx === -1) {
      return jsonResponse({ detail: "Product not found." }, 404);
    }
    if (method === "GET") {
      return jsonResponse(testProducts[idx]);
    }
    if (method === "PATCH") {
      const body = JSON.parse(String(init?.body ?? "{}")) as {
        variantStock?: Record<string, number>;
      };
      const updated = structuredClone(testProducts[idx]);
      if (body.variantStock) {
        for (const [vid, stock] of Object.entries(body.variantStock)) {
          const target = updated.variants.find((v) => v.id === vid);
          if (target) target.stock = stock;
        }
      }
      testProducts[idx] = updated;
      return jsonResponse(updated);
    }
  }

  return jsonResponse({ detail: `Unhandled test fetch: ${method} ${path}` }, 404);
}

globalThis.fetch = testApiFetch as typeof fetch;

beforeEach(() => {
  resetTestCatalog();
});
