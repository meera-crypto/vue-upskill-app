/**
 * Listing route helpers — category lives in the path; other filters stay in the query.
 *
 *   /                     → all products
 *   /gadgets              → category slug only in the path
 *   /gadgets?q=phone      → category + search/filters
 *
 * Legacy `?category=` and `/category/:category` rewrite to `/:category`.
 * Fine-grained DummyJSON slugs (e.g. smartphones) canonicalize to groups.
 */
import { resolveStorefrontCategory } from "@/utils/categoryGroups";
import type {
  RouteLocationNormalizedLoaded,
  RouteRecordName,
} from "vue-router";

export interface ListingLocation {
  name: "products" | "products-category";
  params?: { category: string };
  query: Record<string, string>;
}

export function listingTo(
  options: {
    category?: string | null;
    query?: Record<string, string>;
  } = {},
): ListingLocation {
  const category = resolveStorefrontCategory(options.category);

  const query: Record<string, string> = { ...(options.query ?? {}) };
  delete query.category;

  if (category) {
    return {
      name: "products-category",
      params: { category },
      query,
    };
  }

  return {
    name: "products",
    query,
  };
}

export function categoryFromRoute(
  route: Pick<RouteLocationNormalizedLoaded, "name" | "params" | "query">,
): string {
  if (route.name === "products-category") {
    const params = route.params as { category?: string | string[] };
    const raw = params.category;
    const value = Array.isArray(raw) ? raw[0] : raw;
    return resolveStorefrontCategory(value);
  }

  // Legacy query support while rewriting.
  const raw = route.query?.category;
  if (raw == null || raw === "") return "";
  const value = Array.isArray(raw) ? String(raw[0] ?? "") : String(raw);
  return resolveStorefrontCategory(value);
}

/** True when both locations are listing routes (with or without category). */
export function isListingRouteName(
  name: RouteRecordName | null | undefined | unknown,
): boolean {
  return name === "products" || name === "products-category";
}
