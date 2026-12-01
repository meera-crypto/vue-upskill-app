/** Toolbar sort values — matches `SORT_OPTIONS` in productSort.ts. */
export type SortValue =
  | "featured"
  | "best-selling"
  | "newest"
  | "rating"
  | "discount-desc"
  | "price-asc"
  | "price-desc";

/** Chip / remove-filter groups from `buildActiveChips`. */
export type ActiveFilterGroup =
  | "brands"
  | "colors"
  | "sizes"
  | "ratings"
  | "discounts"
  | "inStock"
  | "price";

/** Filter + sort selections held by `useProductFilters`. */
export interface ListingFilters {
  categories: string[];
  brands: string[];
  colors: string[];
  sizes: string[];
  ratings: number[];
  discounts: number[];
  inStockOnly: boolean;
  priceMin: number;
  priceMax: number;
  sort: SortValue;
}

export interface FilterOption {
  value: string;
  label: string;
}

/** Color swatch option — shared value/label plus hex. */
export interface ColorFilterOption extends FilterOption {
  hex: string;
}

/** Rating / discount threshold options. */
export interface ThresholdFilterOption {
  value: number;
  label: string;
}

export interface SortOption {
  value: SortValue;
  label: string;
}

/** Sidebar / toolbar option lists from `buildFilterOptions`. */
export interface ListingFilterOptions {
  categories: FilterOption[];
  brands: string[];
  colors: ColorFilterOption[];
  sizes: string[];
  ratings: ThresholdFilterOption[];
  discounts: ThresholdFilterOption[];
  sorts: SortOption[];
}

/** Removable active-filter chip. */
export interface ActiveFilterChip {
  id: string;
  group: ActiveFilterGroup;
  value: string | number;
  label: string;
}

export interface PriceBounds {
  min: number;
  max: number;
}

/** Client-side pagination state from `usePagination`. */
export interface ListingPagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  range: { start: number; end: number };
  canPrev: boolean;
  canNext: boolean;
  /** Compact control items, e.g. `[1, "…", 4, 5, 6, "…", 12]`. */
  pageItems: (number | "…")[];
}
