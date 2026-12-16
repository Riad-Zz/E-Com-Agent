import { describe, expect, it } from "vitest";
import productsData from "@/data/products.json";
import categoriesData from "@/data/categories.json";
import usersData from "@/data/users.json";
import reviewsData from "@/data/reviews.json";
import storeConfigData from "@/data/store-config.json";
import type { Product, Category, User } from "@/types/domain";
import { formatPrice, getProductTotalStock, findVariant } from "@/lib/formatters";

describe("UNeed Task 3: Domain contracts, JSON seed data, and formatters", () => {
  it("contains all 15 products with bilingual copy, relative product image paths, and per-(color,size) variant stock", () => {
    const products = productsData as Product[];
    expect(products).toHaveLength(32);

    let hasOutOfStockVariant = false;
    for (const product of products) {
      expect(product.name.ar.length).toBeGreaterThan(0);
      expect(product.name.en.length).toBeGreaterThan(0);
      expect(product.description.ar.length).toBeGreaterThan(0);
      expect(product.description.en.length).toBeGreaterThan(0);
      expect(product.images.length).toBeGreaterThan(0);
      expect(product.images[0]).toMatch(/^products\//);
      expect(product.variants.length).toBeGreaterThan(0);

      let expectedTotal = 0;
      for (const variant of product.variants) {
        expect(variant.stock).toBeGreaterThanOrEqual(0);
        expect(variant.color.length).toBeGreaterThan(0);
        expect(variant.size.length).toBeGreaterThan(0);
        if (variant.stock === 0) hasOutOfStockVariant = true;
        expectedTotal += variant.stock;
      }
      expect(getProductTotalStock(product)).toBe(expectedTotal);
    }
    expect(hasOutOfStockVariant).toBe(true);
  });

  it("includes required mockup categories and both User & Admin demo accounts", () => {
    const categories = categoriesData as Category[];
    const categoryIds = categories.map((c) => c.slug);
    expect(categoryIds).toEqual(
      expect.arrayContaining([
        "men",
        "women",
        "kids",
        "bags",
        "belts",
        "wallets",
        "watches",
        "accessories",
        "winter-wear",
      ])
    );

    const users = usersData as User[];
    expect(users.some((u) => u.email === "sara@uneed.sa" && u.role === "User")).toBe(true);
    expect(users.some((u) => u.email === "admin@uneed.sa" && u.role === "Admin")).toBe(true);
    expect(Array.isArray(reviewsData)).toBe(true);
    expect(storeConfigData.coupons.some((c) => c.code === "FLAT50")).toBe(true);
  });

  it("formats prices in SAR for ar and en locales and resolves (color, size) variants", () => {
    const arPrice = formatPrice(80, "ar");
    const enPrice = formatPrice(80, "en");
    expect(arPrice).toContain("80");
    expect(enPrice).toContain("80");
    expect(enPrice).toMatch(/SAR|ر\.س/);

    const first = (productsData as Product[])[0];
    const v0 = first.variants[0];
    expect(findVariant(first, v0.color, v0.size)?.id).toBe(v0.id);
    expect(findVariant(first, "NonExistent", "XXXL")).toBeUndefined();
  });
});
