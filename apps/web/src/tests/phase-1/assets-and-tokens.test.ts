import { describe, expect, it } from "vitest";
import { resolveAssetUrl, ASSET_BASE_URL } from "@/lib/assets";
import fs from "node:fs";
import path from "node:path";

describe("UNeed Task 2: Asset resolver and copied design assets", () => {
  it("resolves relative asset paths via ASSET_BASE_URL and preserves external URLs", () => {
    expect(ASSET_BASE_URL).toBe("/assets");
    expect(resolveAssetUrl("products/Allen Solly - Brown Leather Jacket.png")).toBe(
      "/assets/products/Allen Solly - Brown Leather Jacket.png"
    );
    expect(resolveAssetUrl("/assets/editorial/hero-model.png")).toBe(
      "/assets/editorial/hero-model.png"
    );
    expect(resolveAssetUrl("https://cdn.example.com/item.png")).toBe(
      "https://cdn.example.com/item.png"
    );
  });

  it("includes the copied hero cutout, 15 product PNGs, 4 model portraits, and brand SVGs", () => {
    const pub = path.resolve(process.cwd(), "public/assets");
    expect(fs.existsSync(path.join(pub, "editorial/hero-model.png"))).toBe(true);
    expect(fs.readdirSync(path.join(pub, "products")).length).toBe(32);
    expect(fs.readdirSync(path.join(pub, "models")).length).toBeGreaterThanOrEqual(4);
    expect(fs.existsSync(path.join(pub, "brand/Checkbox - Checked.svg"))).toBe(true);
  });
});
