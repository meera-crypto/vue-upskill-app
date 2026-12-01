/**
 * useWishlist — shared wishlist (favorites) state for the whole app.
 *
 * Same module-scope pattern as useCart / useToast: every component that
 * calls useWishlist() shares one reactive list. We store a product
 * snapshot so the Favorites page can render without re-fetching.
 *
 * Vue idea: a composable is a function that returns reactive state + methods.
 * Module-level `ref`s mean one shared bag of favorites across routes.
 */
import { ref, computed } from "vue";
import type { Product } from "@/types/product";

const STORAGE_KEY = "mercantile-favorites";

/** Favorites bag keyed by product id (stringified in the object key). */
type WishlistItems = Record<string, Product>;

type ToggleFavoriteResult = "added" | "removed" | null;

function loadFavorites(): WishlistItems {
  if (typeof window === "undefined") return {};

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const next: WishlistItems = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (value && typeof value === "object" && !Array.isArray(value)) {
        // localStorage snapshots are trusted as Product-shaped (same idea as cart).
        next[key] = value as Product;
      }
    }
    return next;
  } catch {
    return {};
  }
}

const items = ref<WishlistItems>(loadFavorites());

function persist() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.value));
  } catch {
    /* Ignore storage failures — favorites still work this session. */
  }
}

/** Product ids currently favorited (for ProductCard `favorited` checks). */
const favoriteIds = computed(() =>
  Object.keys(items.value).map((id) => {
    const asNumber = Number(id);
    return Number.isFinite(asNumber) ? asNumber : id;
  }),
);

const favoriteCount = computed(() => favoriteIds.value.length);

/** Favorited products as an array (stable order by id). */
const favoriteProducts = computed(() =>
  Object.values(items.value).sort((a, b) => Number(a.id) - Number(b.id)),
);

function isFavorite(productId: number | string) {
  return Boolean(items.value[productId]);
}

/** Add if missing, remove if already saved. */
function toggleFavorite(
  product: Product | null | undefined,
): ToggleFavoriteResult {
  if (!product || product.id == null) return null;

  const id = product.id;
  if (items.value[id]) {
    const next = { ...items.value };
    delete next[id];
    items.value = next;
    persist();
    return "removed";
  }

  items.value = {
    ...items.value,
    [id]: { ...product },
  };
  persist();
  return "added";
}

export function useWishlist() {
  return {
    favoriteIds,
    favoriteCount,
    favoriteProducts,
    isFavorite,
    toggleFavorite,
  };
}
