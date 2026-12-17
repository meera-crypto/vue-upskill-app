/**
 * Typed route names / params for Vue Router.
 *
 * Augments `TypesConfig.RouteNamedMap` so `router.push({ name })` and
 * `useRoute()` know which params each named route expects.
 *
 * Listing filters stay in the query string (`?q=&brand=&page=`) — type those
 * separately (e.g. in listing.ts), not as path params.
 *
 * @see https://router.vuejs.org/guide/advanced/typed-routes.html
 */
import type { RouteRecordInfo } from "vue-router";

/** Map of named routes used by `src/router/index.ts`. */
export interface RouteNamedMap {
  products: RouteRecordInfo<
    "products",
    "/",
    Record<never, never>,
    Record<never, never>
  >;

  "products-category": RouteRecordInfo<
    "products-category",
    "/:category",
    { category: string | number },
    { category: string }
  >;

  "product-details": RouteRecordInfo<
    "product-details",
    "/:category/:slug",
    { category: string | number; slug: string | number },
    { category: string; slug: string }
  >;

  "product-details-unscoped": RouteRecordInfo<
    "product-details-unscoped",
    "/product/:slug",
    { slug: string | number },
    { slug: string }
  >;

  /** Legacy `/product?id=` / `?slug=` — params live in the query. */
  "product-details-legacy": RouteRecordInfo<
    "product-details-legacy",
    "/product",
    Record<never, never>,
    Record<never, never>
  >;

  favorites: RouteRecordInfo<
    "favorites",
    "/favorites",
    Record<never, never>,
    Record<never, never>
  >;

  cart: RouteRecordInfo<"cart", "/cart", Record<never, never>, Record<never, never>>;

  checkout: RouteRecordInfo<
    "checkout",
    "/checkout",
    Record<never, never>,
    Record<never, never>
  >;

  "order-confirmation": RouteRecordInfo<
    "order-confirmation",
    "/order/:id",
    { id: string | number },
    { id: string }
  >;

  account: RouteRecordInfo<
    "account",
    "/account",
    Record<never, never>,
    Record<never, never>
  >;

  "404-page": RouteRecordInfo<
    "404-page",
    "/:pathMatch(.*)*",
    { pathMatch: string | string[] },
    { pathMatch: string[] }
  >;
}

declare module "vue-router" {
  interface TypesConfig {
    RouteNamedMap: RouteNamedMap;
  }
}
