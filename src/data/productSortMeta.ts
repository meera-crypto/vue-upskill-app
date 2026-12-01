/**
 * Local sort metadata overlays for DummyJSON products.
 *
 * DummyJSON has no real `salesCount` / `isFeatured` fields. Prefer these
 * when mapping products so Featured and Best Selling sorts feel intentional
 * instead of only using review-count / rating heuristics.
 *
 * Keys are DummyJSON product ids (same set as variant overlays where useful).
 */

interface SortMeta {
  salesCount?: number;
  isFeatured?: boolean;
}
export const PRODUCT_SORT_META: Record<number, SortMeta> = {
  4: { salesCount: 920, isFeatured: true },
  6: { salesCount: 640, isFeatured: false },
  7: { salesCount: 120, isFeatured: false },
  8: { salesCount: 1040, isFeatured: true },
  9: { salesCount: 1080, isFeatured: true },
  10: { salesCount: 1120, isFeatured: true },
  11: { salesCount: 1160, isFeatured: true },
  12: { salesCount: 1200, isFeatured: true },
  13: { salesCount: 1240, isFeatured: true },
  14: { salesCount: 1280, isFeatured: true },
  15: { salesCount: 1320, isFeatured: true },
  16: { salesCount: 1360, isFeatured: true },
  17: { salesCount: 1400, isFeatured: true },
  18: { salesCount: 1440, isFeatured: true },
  19: { salesCount: 1480, isFeatured: true },
  20: { salesCount: 1520, isFeatured: true },
  21: { salesCount: 1560, isFeatured: true },
  22: { salesCount: 1600, isFeatured: true },
  23: { salesCount: 1640, isFeatured: true },
  24: { salesCount: 1680, isFeatured: true },
  25: { salesCount: 1720, isFeatured: true },
  26: { salesCount: 1760, isFeatured: true },
  27: { salesCount: 1800, isFeatured: true },
  28: { salesCount: 1840, isFeatured: true },
  29: { salesCount: 1880, isFeatured: true },
  30: { salesCount: 1920, isFeatured: true },
  31: { salesCount: 1960, isFeatured: true },
  32: { salesCount: 2000, isFeatured: true },
} as const;
