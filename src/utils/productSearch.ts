/**
 * productSearch — pure helpers for matching products against a search query.
 *
 * Shared by listing search and suggestions over the client-side catalog.
 */

import type { Product } from "@/types/product";

/** Fields search helpers read from a product. */
type SearchableProduct = Pick<
  Product,
  "title" | "brand" | "category" | "categoryLabel" | "tags"
>;

/** Accept full products or partial/raw-shaped objects. */
type SearchProductInput = Partial<SearchableProduct> | null | undefined;

/**
 * Case-insensitive partial match on title, brand, tags, or category.
 * `query` may be already trimmed + lowercased, or any string.
 */
export function productMatchesSearch(
  product: SearchProductInput,
  query: string | null | undefined,
): boolean {
  const q = String(query ?? "")
    .trim()
    .toLowerCase();
  if (!q) return true;

  const title = String(product?.title ?? "").toLowerCase();
  if (title.includes(q)) return true;

  const brand = String(product?.brand ?? "").toLowerCase();
  if (brand.includes(q)) return true;

  const category = String(product?.category ?? "").toLowerCase();
  if (category.includes(q)) return true;

  const categoryLabel = String(product?.categoryLabel ?? "").toLowerCase();
  if (categoryLabel.includes(q)) return true;

  const tags = Array.isArray(product?.tags) ? product.tags : [];
  return tags.some((tag) => String(tag).toLowerCase().includes(q));
}

/** First tag that contains the query (for suggestion meta), or "". */
function matchingProductTag(
  product: SearchProductInput,
  query: string | null | undefined,
): string {
  const q = String(query ?? "")
    .trim()
    .toLowerCase();
  if (!q) return "";

  const tags = Array.isArray(product?.tags) ? product.tags : [];
  for (const tag of tags) {
    const label = String(tag ?? "").trim();
    if (label && label.toLowerCase().includes(q)) return label;
  }
  return "";
}

/**
 * Secondary suggestion line: brand, matching tag, or category — so tag-only
 * / brand-only / category-only hits still show why they matched.
 */
export function matchingSearchMeta(
  product: SearchProductInput,
  query: string | null | undefined,
): string {
  const q = String(query ?? "")
    .trim()
    .toLowerCase();
  if (!q) return String(product?.brand ?? "").trim();

  const title = String(product?.title ?? "").toLowerCase();
  if (title.includes(q)) {
    return String(product?.brand ?? "").trim();
  }

  const brand = String(product?.brand ?? "").trim();
  if (brand && brand.toLowerCase().includes(q)) return brand;

  const tag = matchingProductTag(product, q);
  if (tag) return tag;

  const categoryLabel = String(
    product?.categoryLabel || product?.category || "",
  ).trim();
  if (categoryLabel && categoryLabel.toLowerCase().includes(q)) {
    return categoryLabel;
  }

  return brand;
}
