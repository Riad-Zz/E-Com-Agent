import type {
  Category,
  LocalizedText,
  Product,
  ProductVariant,
  Review,
  StoreConfig,
} from "@/types/domain";
import { ApiRequestError, apiFetch } from "@/lib/api-client";
import { getProductTotalStock } from "@/lib/formatters";

export interface ProductFilterInput {
  query?: string;
  categorySlug?: string;
  subcategorySlug?: string;
  minPrice?: number;
  maxPrice?: number;
  color?: string;
  size?: string;
  inStockOnly?: boolean;
  sort?: "latest" | "price-asc" | "price-desc" | "rating";
  isFeatured?: boolean;
  isDeal?: boolean;
  limit?: number;
  offset?: number;
}

export interface CreateProductInput {
  brand: string;
  name: LocalizedText;
  description: LocalizedText;
  additionalInfo?: LocalizedText;
  categoryId: string;
  subcategorySlug?: string;
  price: number;
  originalPrice?: number;
  images: string[];
  tags: string[];
  isFeatured?: boolean;
  isDeal?: boolean;
  variants: Array<Omit<ProductVariant, "id"> & { id?: string }>;
}

interface ProductListApiResponse {
  total: number;
  items: Product[];
  limit?: number | null;
  offset?: number;
}

interface CategoryListApiResponse {
  total: number;
  items: Category[];
}

interface ReviewListApiResponse {
  total: number;
  items: Review[];
}

export function applyProductFilters(
  source: Product[],
  filters?: ProductFilterInput
): Product[] {
  let items = [...source];

  if (filters?.query?.trim()) {
    const tokens = filters.query.trim().toLowerCase().split(/\s+/);
    items = items.filter((p) => {
      const text = [
        p.id,
        p.slug,
        p.brand,
        p.categoryId,
        p.name.en,
        p.name.ar,
        p.description.en,
        p.description.ar,
        ...p.tags,
      ]
        .join(" ")
        .toLowerCase();
      return tokens.every((token) => text.includes(token));
    });
  }

  if (filters?.categorySlug && filters.categorySlug !== "all") {
    items = items.filter((p) => p.categoryId === filters.categorySlug);
  }

  if (filters?.subcategorySlug) {
    items = items.filter((p) => p.subcategorySlug === filters.subcategorySlug);
  }

  if (typeof filters?.minPrice === "number") {
    items = items.filter((p) => p.price >= filters.minPrice!);
  }

  if (typeof filters?.maxPrice === "number") {
    items = items.filter((p) => p.price <= filters.maxPrice!);
  }

  if (filters?.color && filters?.size) {
    const colorTarget = filters.color.toLowerCase();
    const sizeTarget = filters.size.toLowerCase();
    items = items.filter((p) =>
      p.variants.some(
        (v) =>
          v.color.toLowerCase() === colorTarget &&
          v.size.toLowerCase() === sizeTarget &&
          (!filters.inStockOnly || v.stock > 0)
      )
    );
  } else if (filters?.color) {
    const colorTarget = filters.color.toLowerCase();
    items = items.filter((p) =>
      p.variants.some(
        (v) =>
          v.color.toLowerCase() === colorTarget &&
          (!filters.inStockOnly || v.stock > 0)
      )
    );
  } else if (filters?.size) {
    const sizeTarget = filters.size.toLowerCase();
    items = items.filter((p) =>
      p.variants.some(
        (v) =>
          v.size.toLowerCase() === sizeTarget &&
          (!filters.inStockOnly || v.stock > 0)
      )
    );
  } else if (filters?.inStockOnly) {
    items = items.filter((p) => getProductTotalStock(p) > 0);
  }

  if (filters?.isFeatured) {
    items = items.filter((p) => Boolean(p.isFeatured));
  }

  if (filters?.isDeal) {
    items = items.filter((p) => Boolean(p.isDeal));
  }

  switch (filters?.sort) {
    case "price-asc":
      items.sort((a, b) => a.price - b.price);
      break;
    case "price-desc":
      items.sort((a, b) => b.price - a.price);
      break;
    case "rating":
      items.sort((a, b) => b.rating - a.rating);
      break;
    case "latest":
    default:
      items.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      break;
  }

  return items;
}

function buildProductsQueryString(filters?: ProductFilterInput): string {
  const params = new URLSearchParams();

  if (filters?.query?.trim()) {
    params.set("q", filters.query.trim());
  }
  if (filters?.categorySlug && filters.categorySlug !== "all") {
    params.set("category", filters.categorySlug);
  }
  if (filters?.subcategorySlug) {
    params.set("subcategory", filters.subcategorySlug);
  }
  if (typeof filters?.minPrice === "number") {
    params.set("min_price", String(filters.minPrice));
  }
  if (typeof filters?.maxPrice === "number") {
    params.set("max_price", String(filters.maxPrice));
  }
  if (filters?.color) {
    params.set("color", filters.color);
  }
  if (filters?.size) {
    params.set("size", filters.size);
  }
  if (filters?.inStockOnly) {
    params.set("in_stock", "true");
  }
  if (filters?.isFeatured) {
    params.set("is_featured", "true");
  }
  if (filters?.isDeal) {
    params.set("is_deal", "true");
  }
  if (filters?.sort) {
    params.set("sort_by", filters.sort);
  } else {
    params.set("sort_by", "latest");
  }
  if (typeof filters?.limit === "number") {
    params.set("limit", String(filters.limit));
  }
  if (typeof filters?.offset === "number" && filters.offset > 0) {
    params.set("offset", String(filters.offset));
  }

  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export const catalogRepository = {
  async listProducts(filters?: ProductFilterInput): Promise<Product[]> {
    const qs = buildProductsQueryString(filters);
    const data = await apiFetch<ProductListApiResponse>(`/api/products${qs}`);
    return data.items;
  },

  async getProductBySlug(slug: string): Promise<Product | null> {
    if (!slug.trim()) return null;
    try {
      return await apiFetch<Product>(
        `/api/products/${encodeURIComponent(slug.trim())}`
      );
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 404) {
        return null;
      }
      throw error;
    }
  },

  async getProductById(id: string): Promise<Product | null> {
    if (!id.trim()) return null;
    try {
      return await apiFetch<Product>(
        `/api/products/${encodeURIComponent(id.trim())}`
      );
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 404) {
        return null;
      }
      throw error;
    }
  },

  async getRelatedProducts(productId: string, limit = 4): Promise<Product[]> {
    const [target, all] = await Promise.all([
      this.getProductById(productId),
      this.listProducts(),
    ]);
    if (!target) return all.slice(0, limit);
    const sameCategory = all.filter(
      (p) => p.id !== productId && p.categoryId === target.categoryId
    );
    const others = all.filter(
      (p) => p.id !== productId && p.categoryId !== target.categoryId
    );
    return [...sameCategory, ...others].slice(0, limit);
  },

  async listCategories(): Promise<Category[]> {
    const data = await apiFetch<CategoryListApiResponse>("/api/categories");
    return data.items;
  },

  async updateVariantStock(
    productId: string,
    variantId: string,
    newStock: number
  ): Promise<Product> {
    if (!Number.isFinite(newStock) || newStock < 0 || !Number.isInteger(newStock)) {
      throw new Error("Stock must be a non-negative integer.");
    }
    return apiFetch<Product>(
      `/api/products/${encodeURIComponent(productId)}`,
      {
        method: "PATCH",
        admin: true,
        body: JSON.stringify({
          variantStock: { [variantId]: newStock },
        }),
      }
    );
  },

  async createProduct(input: CreateProductInput): Promise<Product> {
    if (input.variants.length === 0) {
      throw new Error("At least one (color, size) variant is required.");
    }
    for (const v of input.variants) {
      if (!Number.isFinite(v.stock) || v.stock < 0) {
        throw new Error("Variant initial stock cannot be negative.");
      }
    }

    return apiFetch<Product>("/api/products", {
      method: "POST",
      admin: true,
      body: JSON.stringify({
        brand: input.brand.trim(),
        name: input.name,
        description: input.description,
        additionalInfo: input.additionalInfo ?? input.description,
        categoryId: input.categoryId,
        subcategorySlug: input.subcategorySlug,
        price: input.price,
        originalPrice: input.originalPrice,
        images:
          input.images.length > 0
            ? input.images
            : ["products/Allen Solly - Women Textured Handheld Bag.png"],
        tags: input.tags,
        isFeatured: input.isFeatured ?? true,
        isDeal: input.isDeal ?? false,
        variants: input.variants.map((v) => ({
          ...v,
          stock: Math.floor(v.stock),
        })),
      }),
    });
  },

  async deleteProduct(productId: string): Promise<void> {
    await apiFetch(`/api/products/${encodeURIComponent(productId)}`, {
      method: "DELETE",
      admin: true,
    });
  },

  async listReviews(productId: string): Promise<Review[]> {
    const data = await apiFetch<ReviewListApiResponse>(
      `/api/products/${encodeURIComponent(productId)}/reviews`
    );
    return data.items;
  },

  async addReview(
    input: Omit<Review, "id" | "createdAt">
  ): Promise<Review> {
    return apiFetch<Review>(
      `/api/products/${encodeURIComponent(input.productId)}/reviews`,
      {
        method: "POST",
        body: JSON.stringify({
          userId: input.userId,
          authorName: input.authorName,
          authorNameLocalized: input.authorNameLocalized,
          authorEmail: input.authorEmail,
          avatar: input.avatar,
          rating: input.rating,
          title: input.title,
          titleLocalized: input.titleLocalized,
          comment: input.comment,
          commentLocalized: input.commentLocalized,
        }),
      }
    );
  },

  async getStoreConfig(): Promise<StoreConfig> {
    return apiFetch<StoreConfig>("/api/store-config");
  },
};
