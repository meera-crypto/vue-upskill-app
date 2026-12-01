/**
 * useRecentlyViewed — products the shopper opened on the details page.
 *
 * Same module-scope pattern as useCart / useWishlist: every caller shares
 * one reactive list. We store product snapshots (newest first) in
 * localStorage so the row survives refresh without re-fetching.
 *
 * Vue idea: `ref` at module scope = app-wide state without Pinia yet.
 */
import { ref, computed } from "vue";
import type { Product } from "@/types/product";

const STORAGE_KEY = "mercantile-recently-viewed";

/** How many products to keep (matches Similar products preview length). */
const RECENTLY_VIEWED_MAX = 8;

function loadRecentlyViewed(): Product[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const next: Product[] = [];
    const seen = new Set<string>();

    for (const value of parsed) {
      if (!value || typeof value !== "object" || Array.isArray(value)) continue;
      if (!("id" in value) || value.id == null) continue;

      const key = String(value.id);
      if (seen.has(key)) continue;
      seen.add(key);
      // localStorage snapshots are trusted as Product-shaped (same idea as wishlist).
      next.push(value as Product);

      if (next.length >= RECENTLY_VIEWED_MAX) break;
    }

    return next;
  } catch {
    return [];
  }
}

const items = ref<Product[]>(loadRecentlyViewed());

function persist() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.value));
  } catch {
    /* Quota / private mode — list still works for this session. */
  }
}

/**
 * Record that the shopper opened a product. Moves existing entries to the
 * front; caps the list at RECENTLY_VIEWED_MAX.
 */
function trackView(product: Product | null | undefined) {
  if (!product || product.id == null) return;

  const id = product.id;
  const without = items.value.filter((item) => String(item.id) !== String(id));
  items.value = [{ ...product }, ...without].slice(0, RECENTLY_VIEWED_MAX);
  persist();
}

/** Newest-first product snapshots. */
const recentlyViewed = computed(() => items.value);

export function useRecentlyViewed() {
  return {
    recentlyViewed,
    trackView,
  };
}
