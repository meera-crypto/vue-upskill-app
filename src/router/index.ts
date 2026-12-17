/**
 * Vue Router — maps URLs to pages.
 *
 * Home: `/` — all-products listing (Hero; design may change later).
 * Category pages: `/:category` — same listing view, scoped + CategoryBanner.
 * Other listing filters stay in the query (`?q=&brand=&page=`).
 * Product details (canonical): `/:category/:slug` e.g. `/gadgets/iphone-x`.
 * Legacy details: `/product/:slug` (rewrites to category path after load).
 * Legacy `/product?id=`, `/products/:id`, and `/category/:category` redirect.
 * `/favorites`, `/cart`, `/checkout`, `/order/:id`, and `/account` are
 * shopping / account pages.
 * Unknown paths hit the catch-all route and show 404Page.
 *
 * Lazy routes: home listing stays eager (first paint). Details, cart,
 * checkout, favorites, account, and 404 load on demand via dynamic `import()`.
 *
 * Route name/param types live in `@/types/router` (vue-router TypesConfig).
 */
import {
  createRouter,
  createWebHistory,
  type LocationQuery,
  type RouteLocationNormalized,
} from "vue-router";
import ProductListingPage from "@/views/ProductListingPage.vue";
import {
  isKnownStorefrontCategory,
  isLegacyCategorySlug,
  resolveStorefrontCategory,
} from "@/utils/categoryGroups";
import "@/types/router";

const ProductDetailsPage = () => import("@/views/ProductDetailsPage.vue");
const FavoritesPage = () => import("@/views/FavoritesPage.vue");
const CartPage = () => import("@/views/CartPage.vue");
const CheckoutPage = () => import("@/views/CheckoutPage.vue");
const OrderConfirmationPage = () => import("@/views/OrderConfirmationPage.vue");
const AccountPage = () => import("@/views/AccountPage.vue");
const Page404 = () => import("@/views/404Page.vue");

/** Path segments reserved for app routes — not treated as category slugs. */
const RESERVED_CATEGORY_SLUGS = new Set([
  "product",
  "products",
  "favorites",
  "cart",
  "checkout",
  "order",
  "account",
  "category",
]);

/**
 * Typed-route `params` is a union of every named route. Read one key safely
 * without narrowing the whole location first.
 */
function routeParam(
  params: RouteLocationNormalized["params"],
  key: string,
): string {
  const raw = (params as Record<string, string | string[] | undefined>)[key];
  if (Array.isArray(raw)) return String(raw[0] ?? "");
  return raw != null ? String(raw) : "";
}

/** Keep optional legacy variant query keys when hopping to the slug route. */
function legacyVariantQuery(query: LocationQuery): Record<string, string> {
  const next: Record<string, string> = {};
  for (const key of ["opts", "variant"] as const) {
    const raw = query[key];
    if (raw == null || raw === "") continue;
    next[key] = Array.isArray(raw) ? String(raw[0] ?? "") : String(raw);
  }
  return next;
}

/**
 * Named jump to the catch-all 404. Must pass `pathMatch` (repeatable param)
 * or Vue Router cannot resolve `/:pathMatch(.*)*` by name.
 */
function toNotFound(to: RouteLocationNormalized) {
  return {
    name: "404-page" as const,
    params: {
      pathMatch: to.path.split("/").filter(Boolean),
    },
    query: to.query,
    hash: to.hash,
  };
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: "/",
      name: "products",
      component: ProductListingPage,
    },
    {
      // Same listing; keeps ?query=… when someone uses the /products URL from the docs.
      // Legacy ?category= is rewritten to /:category by useListingQuerySync.
      path: "/products",
      redirect: (to) => {
        const raw = to.query.category;
        const category = resolveStorefrontCategory(
          Array.isArray(raw) ? raw[0] : raw,
        );
        if (category) {
          const query: LocationQuery = { ...to.query };
          delete query.category;
          return {
            name: "products-category" as const,
            params: { category },
            query,
            hash: to.hash,
          };
        }
        return { name: "products" as const, query: to.query, hash: to.hash };
      },
    },
    {
      // Legacy flat details path — page rewrites to `/:category/:slug` after load.
      path: "/product/:slug",
      name: "product-details-unscoped",
      component: ProductDetailsPage,
    },
    {
      // Legacy query URLs. Slug in query → unscoped path (then category rewrite).
      // Id-only links stay here briefly; ProductDetailsPage redirects after load.
      path: "/product",
      name: "product-details-legacy",
      component: ProductDetailsPage,
      beforeEnter(to) {
        const rawSlug = to.query.slug;
        const slug = Array.isArray(rawSlug) ? rawSlug[0] : rawSlug;
        if (typeof slug === "string" && slug.trim()) {
          return {
            name: "product-details-unscoped" as const,
            params: { slug: slug.trim() },
            query: legacyVariantQuery(to.query),
            hash: to.hash,
          };
        }
        if (to.query.id == null || to.query.id === "") {
          return { name: "products" as const };
        }
        return true;
      },
    },
    {
      // Old path-param URLs → legacy hop (id) or unscoped slug path.
      path: "/products/:id",
      redirect: (to) => {
        const id = routeParam(to.params, "id");
        if (/^\d+$/.test(id)) {
          return {
            name: "product-details-legacy" as const,
            query: { id, ...legacyVariantQuery(to.query) },
            hash: to.hash,
          };
        }
        if (id) {
          return {
            name: "product-details-unscoped" as const,
            params: { slug: id },
            query: legacyVariantQuery(to.query),
            hash: to.hash,
          };
        }
        return { name: "products" as const };
      },
    },
    {
      path: "/favorites",
      name: "favorites",
      component: FavoritesPage,
    },
    {
      path: "/cart",
      name: "cart",
      component: CartPage,
    },
    {
      path: "/checkout",
      name: "checkout",
      component: CheckoutPage,
    },
    {
      path: "/order/:id",
      name: "order-confirmation",
      component: OrderConfirmationPage,
    },
    {
      path: "/account",
      name: "account",
      component: AccountPage,
    },
    {
      // Old /category/:category → /:category (canonical storefront slug)
      path: "/category/:category",
      redirect: (to) => {
        const category = resolveStorefrontCategory(
          routeParam(to.params, "category"),
        );
        if (!category) {
          return { name: "products" as const, query: to.query, hash: to.hash };
        }
        return {
          name: "products-category" as const,
          params: { category },
          query: to.query,
          hash: to.hash,
        };
      },
    },
    {
      // Product details — `/gadgets/iphone-x` (canonical shareable path).
      // Must sit before `/:category` listing; after reserved routes.
      path: "/:category/:slug",
      name: "product-details",
      component: ProductDetailsPage,
      beforeEnter(to) {
        const categorySlug = routeParam(to.params, "category")
          .trim()
          .toLowerCase();
        if (!categorySlug || RESERVED_CATEGORY_SLUGS.has(categorySlug)) {
          return toNotFound(to);
        }
        const productSlug = routeParam(to.params, "slug");
        if (!productSlug.trim()) {
          return toNotFound(to);
        }
        // `/smartphones/foo` → `/gadgets/foo`
        if (isLegacyCategorySlug(categorySlug)) {
          return {
            name: "product-details" as const,
            params: {
              category: resolveStorefrontCategory(categorySlug),
              slug: productSlug.trim(),
            },
            query: to.query,
            hash: to.hash,
          };
        }
        // Unknown category segment → site 404 (skip product fetch).
        if (!isKnownStorefrontCategory(categorySlug)) {
          return toNotFound(to);
        }
        return true;
      },
    },
    {
      // Category listing — e.g. /gadgets?q=phone&page=2
      // Must sit after `/:category/:slug`; before the 404 catch-all.
      path: "/:category",
      name: "products-category",
      component: ProductListingPage,
      beforeEnter(to) {
        const slug = routeParam(to.params, "category").trim().toLowerCase();
        if (!slug || RESERVED_CATEGORY_SLUGS.has(slug)) {
          return toNotFound(to);
        }
        // /smartphones → /gadgets (and other DummyJSON → group redirects)
        if (isLegacyCategorySlug(slug)) {
          return {
            name: "products-category" as const,
            params: { category: resolveStorefrontCategory(slug) },
            query: to.query,
            hash: to.hash,
          };
        }
        // `/not-a-category` must not open the listing (avoids unwanted fetches).
        if (!isKnownStorefrontCategory(slug)) {
          return toNotFound(to);
        }
        return true;
      },
    },
    {
      // Must stay last: matches any path that did not match a route above.
      path: "/:pathMatch(.*)*",
      name: "404-page",
      component: Page404,
    },
  ],
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition;
    if (to.path !== from.path) return { top: 0 };
    // Same details route family, different product slug / category.
    if (
      (to.name === "product-details" ||
        to.name === "product-details-unscoped") &&
      (routeParam(to.params, "slug") !== routeParam(from.params, "slug") ||
        routeParam(to.params, "category") !==
          routeParam(from.params, "category"))
    ) {
      return { top: 0 };
    }
    if (
      to.name === "products-category" &&
      routeParam(to.params, "category") !== routeParam(from.params, "category")
    ) {
      return { top: 0 };
    }
    return false;
  },
});

export default router;
