import { beforeEach, describe, expect, it } from "vitest";
import { catalogRepository } from "@/repositories/catalog-repository";
import { authRepository } from "@/repositories/auth-repository";
import { cartWishlistRepository } from "@/repositories/cart-wishlist-repository";
import { STORAGE_KEYS } from "@/lib/storage";

describe("UNeed Task 5: Catalog, Auth, and ID-Only Cart/Wishlist Repositories", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("combines search, category, price, color, size, and availability filters accurately (FR05)", async () => {
    const all = await catalogRepository.listProducts();
    expect(all).toHaveLength(32);

    const menBlueM = await catalogRepository.listProducts({
      categorySlug: "men",
      color: "Blue",
      size: "M",
      inStockOnly: true,
    });
    expect(menBlueM.length).toBeGreaterThanOrEqual(2);
    expect(menBlueM.every((p) => p.categoryId === "men")).toBe(true);

    const searchExact = await catalogRepository.listProducts({
      query: "Moana",
      categorySlug: "kids",
      minPrice: 50,
      maxPrice: 120,
    });
    expect(searchExact).toHaveLength(1);
    expect(searchExact[0].id).toBe("prod-07");

    const empty = await catalogRepository.listProducts({
      query: "no-such-product-xyz",
    });
    expect(empty).toEqual([]);
  });

  it("stores only product/variant IDs in localStorage and safely prunes stale or corrupt entries", async () => {
    window.localStorage.setItem(STORAGE_KEYS.guestWishlist, "{broken-json");
    expect(await cartWishlistRepository.getWishlistIds(null)).toEqual([]);

    window.localStorage.setItem(
      STORAGE_KEYS.guestWishlist,
      JSON.stringify(["prod-01", "deleted-id-999"])
    );
    window.localStorage.setItem(
      STORAGE_KEYS.guestCart,
      JSON.stringify([
        {
          productId: "prod-01",
          variantId: "v-01-bk-reg",
          color: "Black",
          size: "Regular",
          quantity: 2,
        },
        {
          productId: "missing-prod",
          variantId: "missing-var",
          color: "Red",
          size: "S",
          quantity: 1,
        },
      ])
    );

    const ids = await cartWishlistRepository.getWishlistIds(null);
    expect(ids).toEqual(["prod-01"]);

    const cart = await cartWishlistRepository.getCartRefs(null);
    expect(cart).toHaveLength(1);
    expect(cart[0].productId).toBe("prod-01");
  });

  it("merges guest cart into signed-in account items capped by live variant stock", async () => {
    // user-sara starts with prod-06 / v-06-bk-m qty 1 (stock 8)
    await cartWishlistRepository.saveCartRefs(null, [
      {
        productId: "prod-06",
        variantId: "v-06-bk-m",
        color: "Black",
        size: "M",
        quantity: 99,
      },
    ]);
    await cartWishlistRepository.saveWishlistIds(null, ["prod-03"]);

    const res = await cartWishlistRepository.mergeGuestIntoUser("user-sara");
    expect(res.adjustedItems).toContain("prod-06");

    const mergedCart = await cartWishlistRepository.getCartRefs("user-sara");
    const target = mergedCart.find((i) => i.variantId === "v-06-bk-m");
    expect(target?.quantity).toBe(8);

    const mergedWishlist = await cartWishlistRepository.getWishlistIds("user-sara");
    expect(mergedWishlist).toEqual(expect.arrayContaining(["prod-01", "prod-09", "prod-03"]));
  });

  it("blocks restricted users on login and switches User/Admin demo roles cleanly (FR02)", async () => {
    const blocked = await authRepository.login("noura@uneed.sa", "Password123!");
    expect(blocked).toEqual({ status: "error", code: "restricted" });

    const admin = await authRepository.quickSwitchRole("Admin");
    expect(admin.role).toBe("Admin");
    expect((await authRepository.getSessionUser())?.email).toBe("admin@uneed.sa");

    const user = await authRepository.quickSwitchRole("User");
    expect(user.role).toBe("User");
    expect((await authRepository.getSessionUser())?.email).toBe("sara@uneed.sa");
  });

  it("recovers safely when uneed_deltas is null or malformed in localStorage and matches paired (color, size) variants", async () => {
    window.localStorage.setItem(STORAGE_KEYS.deltas, "null");
    expect(await catalogRepository.listProducts()).toHaveLength(32);

    window.localStorage.setItem(
      STORAGE_KEYS.deltas,
      JSON.stringify({ addedProducts: "invalid", variantStockByKey: [] })
    );
    expect(await catalogRepository.listProducts()).toHaveLength(32);
    expect(await authRepository.login("sara@uneed.sa", "Password123!")).toMatchObject({
      status: "ok",
    });

    // prod-07 has (Red, S) and (Green, XL), NOT (Red, XL) -> should NOT match (Red, XL)
    const exactPair = await catalogRepository.listProducts({
      categorySlug: "kids",
      color: "Red",
      size: "XL",
    });
    expect(exactPair.find((p) => p.id === "prod-07")).toBeUndefined();
  });
});
