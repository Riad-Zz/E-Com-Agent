export const ASSET_BASE_URL =
  process.env.NEXT_PUBLIC_ASSET_BASE_URL?.replace(/\/+$/, "") || "/assets";

/**
 * Resolves a catalog/editorial relative image path against ASSET_BASE_URL while
 * passing through full http(s) URLs, data URLs, or already-prefixed paths.
 */
export function resolveAssetUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return "";
  if (
    pathOrUrl.startsWith("http://") ||
    pathOrUrl.startsWith("https://") ||
    pathOrUrl.startsWith("data:") ||
    pathOrUrl.startsWith("blob:")
  ) {
    return pathOrUrl;
  }
  if (pathOrUrl.startsWith("/assets/")) {
    if (ASSET_BASE_URL === "/assets") return pathOrUrl;
    return `${ASSET_BASE_URL}/${pathOrUrl.slice("/assets/".length)}`;
  }
  const normalized = pathOrUrl.replace(/^\/+/, "");
  return `${ASSET_BASE_URL}/${normalized}`;
}
