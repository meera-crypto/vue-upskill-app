import type { Product } from "./product";

/**
 * Product fields kept on a cart line.
 * Catalog arrays (`variants`, `options`, `reviews`) are stripped so the cart
 * can render without re-fetching; variant choice is stored on the snapshot.
 */
export type CartProductSnapshot = Omit<
  Product,
  "variants" | "options" | "reviews"
> & {
  variantId: string | null;
  selectedOptions: Record<string, string> | null;
};

/** One bag entry: product snapshot + quantity (matches `useCart` CartLine). */
export interface CartLine {
  product: CartProductSnapshot;
  quantity: number;
}

/** What localStorage holds — keyed by variant id or product id. */
export type CartItems = Record<string, CartLine>;

/** Derived row for the cart page (map key included). */
export interface CartLineView extends CartLine {
  key: string;
}
