/**
 * Listing context — shared key for provide/inject between the listing page
 * and ProductGrid / FilterSidebar children.
 *
 * Vue idea: instead of piping ~20 props and ~20 emits through ProductGrid,
 * the page `provide`s one reactive bag and descendants `inject` what they need.
 *
 * TypeScript idea: `InjectionKey<ListingContext>` ties the key to the shape of
 * the bag, so `inject(LISTING_CONTEXT_KEY)` is typed instead of `unknown`.
 */
import type { InjectionKey } from "vue";
import type {
  ActiveFilterChip,
  ListingFilterOptions,
  ListingFilters,
  PriceBounds,
} from "@/types/listing";
import type { Product, ProductVariant } from "@/types/product";

/** What ProductListingPage provides (refs already unwrapped by `reactive`). */
export interface ListingContext {
  filters: ListingFilters;
  filterOptions: ListingFilterOptions;
  priceBounds: PriceBounds;
  activeChips: ActiveFilterChip[];
  hasActiveFilters: boolean;
  /** `{ [productId]: quantity }` summed across variants. */
  cart: Record<string, number>;
  /** Favorited product ids. */
  favorites: Array<string | number>;
  toggleBrand: (value: string) => void;
  toggleColor: (value: string) => void;
  toggleSize: (value: string) => void;
  toggleRating: (value: number) => void;
  toggleDiscount: (value: number) => void;
  toggleInStock: () => void;
  setSort: (value: string) => void;
  setPriceRange: (min: number, max: number) => void;
  removeChip: (chip: ActiveFilterChip | null | undefined) => void;
  clearFilters: () => void;
  clearSearch: () => void;
  retry: () => void;
  addToCart: (product: Product, variant?: ProductVariant | null) => void;
  goToCart: () => void;
  toggleFavorite: (product: Product) => void;
  seeAllOptions: (product: Product) => void;
  prevPage: () => void;
  nextPage: () => void;
  goToPage: (page: number | string) => void;
  loadMore: () => void;
}

export const LISTING_CONTEXT_KEY: InjectionKey<ListingContext> =
  Symbol("listingContext");
