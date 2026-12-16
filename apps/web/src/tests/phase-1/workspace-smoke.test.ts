import { describe, expect, it } from "vitest";
import nextConfig from "../../../next.config";

describe("UNeed monorepo workspace smoke test", () => {
  it("loads Next.js config via Vitest and resolves @/ alias cleanly", async () => {
    expect(nextConfig.images?.unoptimized).toBe(true);
    const mod = await import("@/app/(storefront)/page");
    expect(typeof mod.default).toBe("function");
  });
});
