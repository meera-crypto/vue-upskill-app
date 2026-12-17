/**
 * Rating badge helpers — tone bands + shared props for ProductRating.
 *
 * Tone bands (half-open except the top):
 * - below 1 → red
 * - 1 up to 2 → red–orange
 * - 2 up to 3 → orange–yellow
 * - 3 up to 4 → light green
 * - 4 up to 5 → green (current badge color)
 *
 * Only treat a rating as real when it is a finite number — never invent stars.
 */

export type RatingBadgeTone = "below-1" | "1-2" | "2-3" | "3-4" | "4-5";

/** Minimal product shape needed for rating display. */
export type RatingSource = {
  rating?: number | null;
  reviewCount?: number | null;
};

export type ProductRatingProps = {
  rating: number;
  reviewCount: number | null;
  tone: RatingBadgeTone | null;
  label: string;
};

export function getRatingBadgeTone(
  rating: number | null | undefined,
): RatingBadgeTone | null {
  if (typeof rating !== "number" || !Number.isFinite(rating)) return null;
  if (rating < 1) return "below-1";
  if (rating < 2) return "1-2";
  if (rating < 3) return "2-3";
  if (rating < 4) return "3-4";
  return "4-5";
}

export function hasProductRating(
  product: RatingSource | null | undefined,
): boolean {
  return typeof product?.rating === "number" && Number.isFinite(product.rating);
}

export function getProductRatingLabel(
  product: RatingSource | null | undefined,
): string {
  if (!hasProductRating(product)) return "";
  const score = (product!.rating as number).toFixed(1);
  const reviews = product!.reviewCount;
  if (typeof reviews === "number" && reviews > 0) {
    return `${score} out of 5 stars, ${reviews} review${reviews === 1 ? "" : "s"}`;
  }
  return `${score} out of 5 stars`;
}

/**
 * Props for `<ProductRating>`, or `null` when there is nothing to show.
 * Use with `v-if` + `v-bind` so parents stay thin.
 */
export function getProductRatingProps(
  product: RatingSource | null | undefined,
): ProductRatingProps | null {
  if (!hasProductRating(product)) return null;
  const rating = product!.rating as number;
  return {
    rating,
    reviewCount:
      typeof product!.reviewCount === "number" ? product!.reviewCount : null,
    tone: getRatingBadgeTone(rating),
    label: getProductRatingLabel(product),
  };
}
