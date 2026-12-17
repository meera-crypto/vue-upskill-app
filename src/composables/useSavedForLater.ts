/**
 * useSavedForLater — cart lines parked off the active bag.
 *
 * Same module-scope pattern as useCart / useWishlist: every caller shares
 * one reactive list. We store CartLine snapshots (variant + qty) so the
 * cart page can move items back without re-fetching the catalog.
 *
 * Vue idea: a composable returns reactive state + methods. Module-level
 * `ref`s keep Saved for later in sync across the cart page and refreshes
 * (localStorage).
 */
import { ref, computed } from "vue";
import type { CartItems, CartLine, CartLineView, CartProductSnapshot } from "@/types/cart";

const STORAGE_KEY = "mercantile-saved-for-later";

function loadSaved(): CartItems {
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

const items = ref<CartItems>(loadSaved());

function persist() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.value));
  } catch {
    /* Quota / private mode — saved list still works this session. */
  }
}

/** Total units saved (sum of quantities). */
const savedCount = computed(() =>
  Object.values(items.value).reduce((sum, line) => sum + line.quantity, 0),
);

/** Saved lines as an array (stable order by product id, then line key). */
const savedLines = computed((): CartLineView[] =>
  Object.entries(items.value)
    .map(([key, line]) => ({ key, ...line }))
    .sort((a, b) => {
      const byProduct = Number(a.product.id) - Number(b.product.id);
      if (byProduct !== 0) return byProduct;
      return String(a.key).localeCompare(String(b.key));
    }),
);

/**
 * Park a cart line under Saved for later.
 * Same key replaces any existing saved entry (keeps latest snapshot + qty).
 */
function saveForLater(line: CartLineView | (CartLine & { key: string })) {
  if (!line?.key || !line.product) return;

  const quantity = Math.max(1, Math.floor(Number(line.quantity) || 1));
  items.value = {
    ...items.value,
    [line.key]: {
      product: { ...line.product },
      quantity,
    },
  };
  persist();
}

function removeSaved(lineKey: number | string) {
  const key = String(lineKey);
  if (!items.value[key]) return;
  const next = { ...items.value };
  delete next[key];
  items.value = next;
  persist();
}

function clearSaved() {
  items.value = {};
  persist();
}

export function useSavedForLater() {
  return {
    savedLines,
    savedCount,
    saveForLater,
    removeSaved,
    clearSaved,
  };
}
