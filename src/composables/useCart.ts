/**
 * useCart — shared cart state for the whole app.
 *
 * Vue idea: refs declared at module scope are shared by every caller
 * (same pattern as useToast). Listing, cart page, and the header all
 * see the same bag — switching routes does not reset it.
 *
 * We store a product snapshot + quantity so the cart page can render
 * without re-fetching the catalog. localStorage keeps the cart after refresh
 * (product-listing requirements §7 — Persistent cart).
 *
 * Variants: when a product has size/color choices, each selected variant is
 * its own cart line (keyed by variant id). Quick-view / details should pass
 * the chosen variant; if none is passed, the first in-stock variant is used.
 */
import { ref, computed } from "vue";
import {
  cartLineKey,
  productHasVariants,
  resolveVariantForAdd,
} from "@/utils/variants";
import type { Product, ProductVariant } from "@/types/product";
import type {
  CartItems,
  CartLine,
  CartLineView,
  CartProductSnapshot,
} from "@/types/cart";

const STORAGE_KEY = "mercantile-cart";

function loadCart(): CartItems {
  if (typeof window === "undefined") return {};

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const next: CartItems = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (!value || typeof value !== "object" || Array.isArray(value)) continue;

      const entry = value as { product?: unknown; quantity?: unknown };
      const product = entry.product;
      const quantity = Number(entry.quantity);
      if (!product || typeof product !== "object" || Array.isArray(product)) {
        continue;
      }
      if (!Number.isFinite(quantity) || quantity < 1) continue;

      next[key] = {
        product: product as CartProductSnapshot,
        quantity: Math.floor(quantity),
      };
    }
    return next;
  } catch {
    return {};
  }
}

const items = ref<CartItems>(loadCart());

function persist() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.value));
  } catch {
    /* Quota / private mode — cart still works for this session. */
  }
}

/** Build the snapshot stored on a cart line (variant fields override parent). */
function buildLineProduct(
  product: Product,
  variant: ProductVariant | null,
): CartProductSnapshot {
  const stock = variant ? Number(variant.stock) : Number(product.stock);
  const max = Number.isFinite(stock) && stock > 0 ? Math.floor(stock) : 0;

  const {
    variants: _variants,
    options: _options,
    reviews: _reviews,
    ...rest
  } = product;

  return {
    ...rest,
    price: variant?.price ?? product.price,
    stock: max,
    image: variant?.image ?? product.image,
    sku: variant?.sku || product.sku || "",
    variantId: variant?.id ?? null,
    selectedOptions:
      variant?.options && typeof variant.options === "object"
        ? { ...variant.options }
        : null,
  };
}

/** Total units in the cart (sum of quantities). */
const cartCount = computed(() =>
  Object.values(items.value).reduce((sum, line) => sum + line.quantity, 0),
);

/** Cart lines as an array (stable order by product id, then line key). */
const cartLines = computed((): CartLineView[] =>
  Object.entries(items.value)
    .map(([key, line]) => ({ key, ...line }))
    .sort((a, b) => {
      const byProduct = Number(a.product.id) - Number(b.product.id);
      if (byProduct !== 0) return byProduct;
      return String(a.key).localeCompare(String(b.key));
    }),
);

/** Sum of price × quantity for every line. */
const cartSubtotal = computed(() =>
  cartLines.value.reduce((sum, line) => {
    const price = Number(line.product.price);
    const safePrice = Number.isFinite(price) ? price : 0;
    return sum + safePrice * line.quantity;
  }, 0),
);

/** Quantity for one cart line key (variant id or product id). */
function getQuantity(lineKey: number | string) {
  return items.value[String(lineKey)]?.quantity ?? 0;
}

function isInCart(lineKey: number | string) {
  return getQuantity(lineKey) > 0;
}

/**
 * First add sets quantity (default 1). Listing cards then show “Go to cart”
 * instead of bumping qty. Details can pass a dropdown/custom qty + variant;
 * cart page still owns later +/- updates.
 *
 * @returns true when the line was newly added
 */
function addToCart(
  product: Product | null | undefined,
  quantity = 1,
  variant: ProductVariant | null = null,
) {
  if (!product || product.id == null) return false;

  let resolved: ProductVariant | null = null;
  if (productHasVariants(product)) {
    resolved = resolveVariantForAdd(product, variant);
    if (!resolved || (Number(resolved.stock) || 0) <= 0) return false;
  } else if ((product.stock ?? 0) <= 0) {
    return false;
  }

  const key = cartLineKey(product, resolved);
  if (!key || items.value[key]) return false;

  const lineProduct = buildLineProduct(product, resolved);
  if ((lineProduct.stock ?? 0) <= 0) return false;

  const max = lineProduct.stock;
  const qty = Math.min(max, Math.max(1, Math.floor(Number(quantity) || 1)));

  const line: CartLine = { product: lineProduct, quantity: qty };
  items.value = {
    ...items.value,
    [key]: line,
  };
  persist();
  return true;
}

/**
 * Buy now: ensure the item is in the cart (qty 1 if new).
 * Caller navigates to the cart route.
 *
 * @returns true when the product can proceed to cart
 */
function buyNow(
  product: Product | null | undefined,
  variant: ProductVariant | null = null,
) {
  if (!product) return false;

  let resolved: ProductVariant | null = null;
  if (productHasVariants(product)) {
    resolved = resolveVariantForAdd(product, variant);
    if (!resolved || (Number(resolved.stock) || 0) <= 0) return false;
  } else if ((product.stock ?? 0) <= 0) {
    return false;
  }

  const key = cartLineKey(product, resolved);
  if (!isInCart(key)) {
    return addToCart(product, 1, resolved);
  }
  return true;
}

function setQuantity(lineKey: number | string, quantity: number) {
  const key = String(lineKey);
  const line = items.value[key];
  if (!line) return;

  const stock = Number(line.product.stock);
  const max = Number.isFinite(stock) && stock > 0 ? stock : 1;
  const next = Math.min(max, Math.max(0, Math.floor(Number(quantity) || 0)));

  if (next < 1) {
    removeFromCart(key);
    return;
  }

  items.value = {
    ...items.value,
    [key]: { ...line, quantity: next },
  };
  persist();
}

function increment(lineKey: number | string) {
  const key = String(lineKey);
  const line = items.value[key];
  if (!line) return;
  setQuantity(key, line.quantity + 1);
}

function decrement(lineKey: number | string) {
  const key = String(lineKey);
  const line = items.value[key];
  if (!line) return;
  setQuantity(key, line.quantity - 1);
}

function removeFromCart(lineKey: number | string) {
  const key = String(lineKey);
  if (!items.value[key]) return;
  const next = { ...items.value };
  delete next[key];
  items.value = next;
  persist();
}

/**
 * Put a saved CartLine snapshot back into the cart by key.
 * Used by “Move to cart” from Saved for later — snapshots already have
 * variant fields, so we skip addToCart’s Product/variant resolution.
 *
 * If the key is already in the cart, quantities merge (capped by stock).
 *
 * @returns true when the line is in the cart afterward
 */
function restoreLine(line: CartLineView | (CartLine & { key: string })) {
  if (!line?.key || !line.product) return false;

  const key = String(line.key);
  const stock = Number(line.product.stock);
  const max = Number.isFinite(stock) && stock > 0 ? Math.floor(stock) : 0;
  if (max < 1) return false;

  const incoming = Math.max(1, Math.floor(Number(line.quantity) || 1));
  const existing = items.value[key];
  const combined = (existing?.quantity ?? 0) + incoming;
  const quantity = Math.min(max, combined);

  items.value = {
    ...items.value,
    [key]: {
      product: existing?.product ?? { ...line.product },
      quantity,
    },
  };
  persist();
  return true;
}

function clearCart() {
  items.value = {};
  persist();
}

/**
 * Shape ProductGrid / ProductCard expect: `{ [productId]: quantity }`.
 * Sums quantities across every variant line of the same product so cards
 * still show “Go to cart” after any variant was added.
 */
const cartQuantities = computed(() => {
  const map: Record<string, number> = {};
  for (const line of Object.values(items.value)) {
    const productId = String(line.product.id);
    map[productId] = (map[productId] ?? 0) + line.quantity;
  }
  return map;
});

export function useCart() {
  return {
    items,
    cartLines,
    cartCount,
    cartSubtotal,
    cartQuantities,
    getQuantity,
    isInCart,
    addToCart,
    buyNow,
    restoreLine,
    setQuantity,
    increment,
    decrement,
    removeFromCart,
    clearCart,
  };
}
