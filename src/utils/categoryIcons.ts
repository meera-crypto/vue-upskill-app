/**
 * Map storefront category slugs → Lucide icons (desktop category strip).
 * Slugs match `STOREFRONT_LABELS` / `resolveStorefrontCategory` in categoryGroups.ts.
 */
import {
  Sparkles,
  Armchair,
  ShoppingBasket,
  Lamp,
  UtensilsCrossed,
  Shirt,
  Bike,
  Droplets,
  Cpu,
  Dumbbell,
  Glasses,
  Car,
  ShoppingBag,
  Tag,
} from "@lucide/vue";
import type { Component } from "vue";

/** Known storefront slugs that have a dedicated chip icon. */
export type StorefrontCategorySlug =
  | "beauty"
  | "furniture"
  | "groceries"
  | "home"
  | "kitchen"
  | "mens"
  | "motorcycle"
  | "skin-care"
  | "gadgets"
  | "sports"
  | "sunglasses"
  | "vehicle"
  | "womens";

const CATEGORY_ICONS: Record<StorefrontCategorySlug, Component> = {
  beauty: Sparkles,
  furniture: Armchair,
  groceries: ShoppingBasket,
  home: Lamp,
  kitchen: UtensilsCrossed,
  mens: Shirt,
  motorcycle: Bike,
  "skin-care": Droplets,
  gadgets: Cpu,
  sports: Dumbbell,
  sunglasses: Glasses,
  vehicle: Car,
  womens: ShoppingBag,
};

function isStorefrontCategorySlug(
  slug: string,
): slug is StorefrontCategorySlug {
  return Object.hasOwn(CATEGORY_ICONS, slug);
}

/** Icon for a storefront category chip; unknown / empty → generic Tag. */
export function getCategoryIcon(slug: string | null | undefined): Component {
  if (!slug || !isStorefrontCategorySlug(slug)) return Tag;
  return CATEGORY_ICONS[slug];
}
