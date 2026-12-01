/**
 * filterOptions — pure builders for filter sidebar options and active chips.
 *
 * useProductFilters keeps reactive state; these helpers stay free of Vue so
 * they are easier to read and test.
 */

import type {
  ActiveFilterChip,
  ListingFilterOptions,
  ListingFilters,
  ThresholdFilterOption,
} from "@/types/listing";
import type { Product } from "@/types/product";
import { COLOR_SWATCH_HEX } from "@/utils/productModel";
import { SORT_OPTIONS } from "@/utils/productSort";

const COLOR_HEX: Record<string, string> = COLOR_SWATCH_HEX;

const RATING_FILTER_OPTIONS: ThresholdFilterOption[] = [
  { value: 4, label: "4 ★ & above" },
  { value: 3, label: "3 ★ & above" },
  { value: 2, label: "2 ★ & above" },
  { value: 1, label: "1 ★ & above" },
];

const DISCOUNT_FILTER_OPTIONS: ThresholdFilterOption[] = [
  { value: 5, label: "5% or more" },
  { value: 10, label: "10% or more" },
  { value: 15, label: "15% or more" },
];

/** Prefer common clothing size order; fall back to localeCompare. */
const SIZE_ORDER: readonly string[] = [
  "XXS",
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "XXXL",
];

function compareSizeLabels(a: string, b: string): number {
  const ia = SIZE_ORDER.indexOf(String(a).toUpperCase());
  const ib = SIZE_ORDER.indexOf(String(b).toUpperCase());
  if (ia !== -1 && ib !== -1) return ia - ib;
  if (ia !== -1) return -1;
  if (ib !== -1) return 1;
  const numA = Number(a);
  const numB = Number(b);
  if (Number.isFinite(numA) && Number.isFinite(numB)) return numA - numB;
  return String(a).localeCompare(String(b), undefined, { numeric: true });
}

/**
 * Build the filter sidebar option lists from the catalog.
 *
 * Brand / size lists depend on category: selected category → options that
 * appear in that category only; no category → whole catalog.
 * Size only appears for products that actually have a Size option.
 */
export function buildFilterOptions(
  catalogList: readonly Product[] | null | undefined | unknown,
  selectedCategories: readonly string[] | null | undefined,
): ListingFilterOptions {
  const categoriesMap = new Map<string, string>();
  const brands = new Set<string>();
  const colors = new Set<string>();
  const sizes = new Set<string>();
  const list: Product[] = Array.isArray(catalogList)
    ? (catalogList as Product[])
    : [];
  const categories = Array.isArray(selectedCategories)
    ? selectedCategories
    : [];

  const scopedProducts =
    categories.length > 0
      ? list.filter((product) => categories.includes(product?.category))
      : list;

  for (const product of list) {
    if (product?.category) {
      categoriesMap.set(
        product.category,
        product.categoryLabel || product.category,
      );
    }
    for (const color of product?.colors ?? []) {
      colors.add(color);
    }
  }

  for (const product of scopedProducts) {
    if (product?.brand) brands.add(product.brand);
    for (const size of product?.sizes ?? []) {
      if (size) sizes.add(size);
    }
  }

  return {
    categories: [...categoriesMap.entries()]
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) =>
        a.label.localeCompare(b.label, undefined, { sensitivity: "base" }),
      ),
    brands: [...brands].sort((a, b) => a.localeCompare(b)),
    colors: [...colors]
      .sort((a, b) => a.localeCompare(b))
      .map((name) => ({
        value: name,
        label: name.charAt(0).toUpperCase() + name.slice(1),
        hex: COLOR_HEX[name] ?? "#ccc",
      })),
    sizes: [...sizes].sort(compareSizeLabels),
    ratings: RATING_FILTER_OPTIONS,
    discounts: DISCOUNT_FILTER_OPTIONS,
    sorts: SORT_OPTIONS,
  };
}

interface BuildActiveChipsArgs {
  filters: Pick<
    ListingFilters,
    | "brands"
    | "colors"
    | "sizes"
    | "ratings"
    | "discounts"
    | "inStockOnly"
    | "priceMin"
    | "priceMax"
  >;
  filterOptions: Pick<ListingFilterOptions, "colors">;
  isPriceFiltered: boolean;
  priceMin: number;
  priceMax: number;
  priceFormatter: { format: (value: number) => string };
}

/** Build removable active-filter chips from the current filter state. */
export function buildActiveChips({
  filters,
  filterOptions,
  isPriceFiltered,
  priceMin,
  priceMax,
  priceFormatter,
}: BuildActiveChipsArgs): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];

  // Category is path/header-strip only — not an active filter chip.
  // Clear it via the header category control, not this row.

  for (const value of filters.brands) {
    chips.push({
      id: `brand:${value}`,
      group: "brands",
      value,
      label: value,
    });
  }

  for (const value of filters.colors) {
    const opt = filterOptions.colors.find((c) => c.value === value);
    chips.push({
      id: `color:${value}`,
      group: "colors",
      value,
      label: opt?.label ?? value,
    });
  }

  for (const value of filters.sizes) {
    chips.push({
      id: `size:${value}`,
      group: "sizes",
      value,
      label: `Size ${value}`,
    });
  }

  for (const value of filters.ratings) {
    const opt = RATING_FILTER_OPTIONS.find((r) => r.value === value);
    chips.push({
      id: `rating:${value}`,
      group: "ratings",
      value,
      label: opt?.label ?? `${value}★ & up`,
    });
  }

  for (const value of filters.discounts) {
    const opt = DISCOUNT_FILTER_OPTIONS.find((d) => d.value === value);
    chips.push({
      id: `discount:${value}`,
      group: "discounts",
      value,
      label: opt?.label ?? `${value}% or more`,
    });
  }

  if (filters.inStockOnly) {
    chips.push({
      id: "inStock",
      group: "inStock",
      value: "inStock",
      label: "In stock",
    });
  }

  if (isPriceFiltered) {
    chips.push({
      id: "price",
      group: "price",
      value: "price",
      label: `${priceFormatter.format(priceMin)} – ${priceFormatter.format(priceMax)}`,
    });
  }

  return chips;
}
