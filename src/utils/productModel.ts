/**
 * productModel — pure helpers that shape DummyJSON products into our app model.
 *
 * Kept out of productService so UI/composables can import constants and
 * discount helpers without pulling in fetch logic.
 *
 * Variant note: if the API product already includes `options` + `variants`, we
 * normalize those into our app shape. Otherwise selected DummyJSON ids get a
 * local overlay from `productVariants` so the details page can practise
 * selection today.
 */

import { PRODUCT_SORT_META } from "@/data/productSortMeta";
import { PRODUCT_VARIANT_OVERLAYS } from "@/data/productVariants";
import type {
  Product,
  ProductOption,
  ProductReview,
  ProductVariant,
  VariantOverlay,
} from "@/types/product";
import {
  resolveStorefrontCategory,
  storefrontCategoryLabel,
} from "@/utils/categoryGroups";

/** Shown when a product has no usable image URL (neutral SVG placeholder). */
export const PRODUCT_IMAGE_FALLBACK =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300" role="img" aria-label="Product image unavailable">
      <rect width="300" height="300" fill="#e8e6e3"/>
      <text x="150" y="155" text-anchor="middle" fill="#8a8580" font-family="system-ui,sans-serif" font-size="16">No image</text>
    </svg>`,
  );

/** Turn a title into a URL-friendly slug. */
function slugify(title: unknown): string {
  return String(title ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export interface DiscountCheckProduct {
  price?: unknown;
  originalPrice?: unknown;
  discountPercentage?: unknown;
}

/**
 * True only for a real, displayable discount (requirements: no misleading savings).
 * - percent must be finite, > 0, < 100
 * - rounded label must be at least 1% (avoids “0% off”)
 * - original price must be a number higher than the sale price
 */
export function hasValidDiscount(
  product: DiscountCheckProduct | null | undefined,
): boolean {
  const price = Number(product?.price);
  const original = Number(product?.originalPrice);
  const percent = Number(product?.discountPercentage);

  if (!Number.isFinite(price) || price < 0) return false;
  if (!Number.isFinite(percent) || percent <= 0 || percent >= 100) return false;
  if (Math.round(percent) < 1) return false;
  if (!Number.isFinite(original) || original <= price) return false;

  return true;
}

/**
 * DummyJSON's `price` is the current (sale) price.
 * Rebuild original price from discountPercentage when the discount is valid.
 */
function originalPriceFromDiscount(
  price: unknown,
  discountPercentage: unknown,
): number | null {
  const current = Number(price);
  const discount = Number(discountPercentage);

  if (!Number.isFinite(current) || current < 0) return null;
  if (!Number.isFinite(discount) || discount <= 0 || discount >= 100) {
    return null;
  }
  if (Math.round(discount) < 1) return null;

  return Number((current / (1 - discount / 100)).toFixed(2));
}

/** Normalize API discount % — 0 means “no discount to show”. */
function sanitizeDiscountPercentage(discountPercentage: unknown): number {
  const discount = Number(discountPercentage);
  if (!Number.isFinite(discount) || discount <= 0 || discount >= 100) {
    return 0;
  }
  if (Math.round(discount) < 1) return 0;
  return discount;
}

const KNOWN_COLORS = [
  "black",
  "white",
  "red",
  "blue",
  "green",
  "yellow",
  "pink",
  "purple",
  "brown",
  "grey",
  "orange",
  "beige",
  "gold",
  "silver",
  "navy",
  "cream",
] as const;

type KnownColor = (typeof KNOWN_COLORS)[number];

const KNOWN_COLOR_LIST: readonly string[] = KNOWN_COLORS;

/** CSS hex values for filter swatches (keys match extracted color names). */
export const COLOR_SWATCH_HEX: Record<KnownColor, string> = {
  black: "#1a1a1a",
  white: "#f5f5f5",
  red: "#c62828",
  blue: "#1565c0",
  green: "#2e7d32",
  yellow: "#f9a825",
  pink: "#c2185b",
  purple: "#6a1b9a",
  brown: "#6d4c41",
  grey: "#757575",
  orange: "#ef6c00",
  beige: "#d7ccc8",
  gold: "#c9a227",
  silver: "#b0bec5",
  navy: "#1a237e",
  cream: "#fff8e7",
};

/**
 * DummyJSON does not ship a colors field. Pull named colors from title /
 * description so the listing can offer color swatch filters.
 */
function extractColors(title: string, description: string): string[] {
  const text = `${title} ${description}`.toLowerCase();
  const found = new Set<string>();

  for (const color of KNOWN_COLORS) {
    const pattern = new RegExp(`\\b${color}\\b`, "i");
    if (pattern.test(text)) found.add(color);
  }

  // Treat American "gray" as the same option as "grey".
  if (/\bgray\b/i.test(text)) found.add("grey");

  return [...found];
}

/**
 * Turn a storefront category slug into a readable label.
 * Grouped categories (Beauty, Mens, Womens, Gadgets) get fixed labels;
 * everything else is title-cased from the slug.
 */
export function formatCategoryLabel(category: unknown): string {
  return storefrontCategoryLabel(category);
}

interface ResolvedVariants {
  options: ProductOption[];
  variants: ProductVariant[];
  stock: number;
  colors: string[];
}

/** Map one DummyJSON product into our app product model. */
export function mapDummyProduct(raw: Record<string, unknown>): Product {
  const title =
    typeof raw.title === "string" && raw.title.trim()
      ? raw.title.trim()
      : "Untitled product";

  const description =
    typeof raw.description === "string" ? raw.description : "";

  const price = Number(raw.price);
  const safePrice = Number.isFinite(price) && price >= 0 ? price : 0;
  const safeDiscount = sanitizeDiscountPercentage(raw.discountPercentage);
  const originalPrice = originalPriceFromDiscount(safePrice, safeDiscount);
  /** Drop % if we couldn’t derive a higher original price. */
  const displayDiscount =
    originalPrice != null && originalPrice > safePrice ? safeDiscount : 0;

  const images = Array.isArray(raw.images)
    ? raw.images.filter(
        (url): url is string => typeof url === "string" && url.length > 0,
      )
    : [];

  if (
    images.length === 0 &&
    typeof raw.thumbnail === "string" &&
    raw.thumbnail
  ) {
    images.push(raw.thumbnail);
  }

  const image = images[0] ?? PRODUCT_IMAGE_FALLBACK;
  /** Smaller URL when DummyJSON provides one — used in <picture> on mobile. */
  const thumbnail =
    typeof raw.thumbnail === "string" && raw.thumbnail.trim()
      ? raw.thumbnail.trim()
      : image;
  const stock = Number(raw.stock);
  const rawReviews = Array.isArray(raw.reviews) ? raw.reviews : [];
  const reviews: ProductReview[] = rawReviews
    .map((entry): ProductReview | null => {
      if (!entry || typeof entry !== "object") return null;
      const review = entry as Record<string, unknown>;
      const reviewRating = Number(review.rating);
      return {
        rating: Number.isFinite(reviewRating) ? reviewRating : null,
        comment:
          typeof review.comment === "string" ? review.comment.trim() : "",
        date: typeof review.date === "string" ? review.date : "",
        reviewerName:
          typeof review.reviewerName === "string"
            ? review.reviewerName.trim()
            : "Customer",
      };
    })
    .filter((review): review is ProductReview => review != null);
  const rating = typeof raw.rating === "number" ? raw.rating : null;
  /** DummyJSON fine-grained slug → storefront group (beauty / mens / …). */
  const category = resolveStorefrontCategory(
    typeof raw.category === "string" ? raw.category : "",
  );
  const meta =
    raw.meta && typeof raw.meta === "object"
      ? (raw.meta as Record<string, unknown>)
      : {};
  const createdAt =
    typeof meta.createdAt === "string" && meta.createdAt
      ? meta.createdAt
      : typeof raw.createdAt === "string" && raw.createdAt
        ? raw.createdAt
        : null;

  const tags = Array.isArray(raw.tags)
    ? raw.tags.filter(
        (tag): tag is string => typeof tag === "string" && Boolean(tag.trim()),
      )
    : [];

  /**
   * Variants: prefer API payload when present; else local overlay by id.
   * PDP / cart only care about the normalized `options` + `variants` shape.
   */
  const {
    options,
    variants,
    stock: variantStock,
    colors: variantColors,
  } = resolveProductVariants(raw, images);

  const salesCount = resolveSalesCount(raw, raw.id, reviews.length);
  const isFeatured = resolveIsFeatured(raw, raw.id, rating, displayDiscount);

  const apiColors = normalizeColorList(raw.colors);
  const mappedColors =
    apiColors.length > 0
      ? apiColors
      : variantColors.length > 0
        ? variantColors
        : extractColors(title, description);
  /** Size values from the Size option (listing filter); empty when N/A. */
  const mappedSizes = sizesFromOptions(options);

  const mappedStock =
    variants.length > 0
      ? variantStock
      : Number.isFinite(stock) && stock > 0
        ? stock
        : 0;

  const id: Product["id"] =
    typeof raw.id === "string" || typeof raw.id === "number"
      ? raw.id
      : String(raw.id ?? "");

  return {
    id,
    title,
    /** Alias of title — used by current ProductCard templates. */
    name: title,
    slug: slugify(title),
    brand: typeof raw.brand === "string" ? raw.brand : "",
    category,
    categoryLabel: formatCategoryLabel(category),
    description,
    price: safePrice,
    originalPrice: displayDiscount > 0 ? originalPrice : null,
    discountPercentage: displayDiscount,
    rating,
    reviewCount: reviews.length > 0 ? reviews.length : null,
    /** Used by Best Seller sort (API / local overlay / stable fallback). */
    salesCount,
    createdAt,
    stock: mappedStock,
    images: images.length > 0 ? images : [PRODUCT_IMAGE_FALLBACK],
    /** Primary (larger) image for cards / tablet+. */
    image,
    /** Prefer for narrow viewports via picture/source. */
    thumbnail,
    colors: mappedColors,
    /** Size option values for the listing Size filter (empty when none). */
    sizes: mappedSizes,
    /** From API variants when present; otherwise local overlay (or empty). */
    options,
    variants,
    isFeatured,
    /** Detail-page extras from DummyJSON (safe empty defaults for listing). */
    reviews,
    tags,
    sku: typeof raw.sku === "string" ? raw.sku : "",
    warrantyInformation:
      typeof raw.warrantyInformation === "string"
        ? raw.warrantyInformation
        : "",
    shippingInformation:
      typeof raw.shippingInformation === "string"
        ? raw.shippingInformation
        : "",
    returnPolicy: typeof raw.returnPolicy === "string" ? raw.returnPolicy : "",
    availabilityStatus:
      typeof raw.availabilityStatus === "string" ? raw.availabilityStatus : "",
  };
}

/** Map a DummyJSON products list response. */
export function mapDummyProductsResponse(
  payload: { products?: unknown[] } | null | undefined,
): Product[] {
  const list = Array.isArray(payload?.products) ? payload.products : [];
  return list.map((item) =>
    mapDummyProduct(
      item && typeof item === "object" ? (item as Record<string, unknown>) : {},
    ),
  );
}

/** Choose a variant source: API fields first, then local overlay by id. */
function resolveProductVariants(
  raw: Record<string, unknown>,
  images: string[],
): ResolvedVariants {
  const fromApi = normalizeVariantSource(
    {
      options: raw.options,
      variants: raw.variants,
    },
    images,
  );
  if (fromApi.variants.length > 0) return fromApi;

  const overlay = PRODUCT_VARIANT_OVERLAYS[Number(raw.id)];
  return normalizeVariantSource(overlay, images);
}

/**
 * Normalize API or local `{ options, variants }` into the app variant shape.
 * Accepts a few common aliases so a future API swap is less brittle.
 */
function normalizeVariantSource(
  source:
    | VariantOverlay
    | { options?: unknown; variants?: unknown }
    | null
    | undefined,
  images: string[],
): ResolvedVariants {
  if (!source || typeof source !== "object") {
    return { options: [], variants: [], stock: 0, colors: [] };
  }

  const variants = normalizeVariants(source.variants, images);
  if (variants.length === 0) {
    return { options: [], variants: [], stock: 0, colors: [] };
  }

  let options = normalizeOptions(source.options);
  if (options.length === 0) {
    options = deriveOptionsFromVariants(variants);
  }

  const stockTotal = variants.reduce((sum, variant) => sum + variant.stock, 0);
  const colors = colorsFromOptions(options);

  return { options, variants, stock: stockTotal, colors };
}

function normalizeOptions(rawOptions: unknown): ProductOption[] {
  if (!Array.isArray(rawOptions)) return [];

  return rawOptions
    .map((option): ProductOption | null => {
      if (!option || typeof option !== "object") return null;
      const entry = option as Record<string, unknown>;
      const name =
        typeof entry.name === "string"
          ? entry.name.trim()
          : typeof entry.title === "string"
            ? entry.title.trim()
            : "";
      if (!name) return null;

      /** Support `{ values: string[] }` and Shopify-like `{ optionValues: [{ name }] }`. */
      let values: string[] = [];
      if (Array.isArray(entry.values)) {
        values = entry.values
          .map((value) => {
            if (typeof value === "string") return value.trim();
            if (value && typeof value === "object" && "name" in value) {
              return String((value as { name?: unknown }).name ?? "").trim();
            }
            return "";
          })
          .filter(Boolean);
      } else if (Array.isArray(entry.optionValues)) {
        values = entry.optionValues
          .map((value) => {
            if (!value || typeof value !== "object") return "";
            return String((value as { name?: unknown }).name ?? "").trim();
          })
          .filter(Boolean);
      }

      if (values.length === 0) return null;
      return { name, values: [...new Set(values)] };
    })
    .filter((option): option is ProductOption => option != null);
}

function normalizeVariants(
  rawVariants: unknown,
  images: string[],
): ProductVariant[] {
  if (!Array.isArray(rawVariants)) return [];

  return rawVariants
    .map((entry): ProductVariant | null => {
      if (!entry || typeof entry !== "object") return null;
      const variant = entry as Record<string, unknown>;
      const id = variant.id != null ? String(variant.id) : "";
      if (!id) return null;

      const price = Number(variant.price);
      const stock = readVariantStock(variant);
      const imageIndex = Number(variant.imageIndex);
      const explicitImage =
        typeof variant.image === "string" && variant.image.trim()
          ? variant.image.trim()
          : typeof variant.imageUrl === "string" && variant.imageUrl.trim()
            ? variant.imageUrl.trim()
            : "";
      const imageFromIndex =
        Number.isFinite(imageIndex) && imageIndex >= 0 && images[imageIndex]
          ? images[imageIndex]
          : "";
      const image = explicitImage || imageFromIndex || undefined;

      const optionMap = normalizeVariantOptionMap(variant);

      return {
        id,
        sku: typeof variant.sku === "string" ? variant.sku : "",
        options: optionMap,
        price: Number.isFinite(price) && price >= 0 ? price : 0,
        stock: Number.isFinite(stock) && stock > 0 ? Math.floor(stock) : 0,
        ...(image ? { image } : {}),
        ...(Number.isFinite(imageIndex) && imageIndex >= 0
          ? { imageIndex: Math.floor(imageIndex) }
          : {}),
      };
    })
    .filter((variant): variant is ProductVariant => variant != null);
}

/** Build `{ Color: "Blue", Size: "M" }` from several common API shapes. */
function normalizeVariantOptionMap(
  variant: Record<string, unknown>,
): Record<string, string> {
  const direct =
    (variant.options && typeof variant.options === "object"
      ? variant.options
      : null) ||
    (variant.selectedOptions && typeof variant.selectedOptions === "object"
      ? variant.selectedOptions
      : null);

  if (direct && !Array.isArray(direct)) {
    const map: Record<string, string> = {};
    for (const [key, value] of Object.entries(
      direct as Record<string, unknown>,
    )) {
      if (value == null || value === "") continue;
      map[String(key)] = String(value);
    }
    return map;
  }

  /** Shopify-like: `selectedOptions: [{ name, value }, …]` */
  if (Array.isArray(variant.selectedOptions)) {
    const map: Record<string, string> = {};
    for (const entry of variant.selectedOptions) {
      if (!entry || typeof entry !== "object") continue;
      const row = entry as Record<string, unknown>;
      const name = typeof row.name === "string" ? row.name.trim() : "";
      const value =
        row.value != null
          ? String(row.value).trim()
          : row.optionValue != null
            ? String(row.optionValue).trim()
            : "";
      if (name && value) map[name] = value;
    }
    return map;
  }

  return {};
}

function readVariantStock(variant: Record<string, unknown>): number {
  const candidates = [
    variant.stock,
    variant.inventoryQuantity,
    variant.inventory_quantity,
    variant.quantity,
  ];
  for (const candidate of candidates) {
    const n = Number(candidate);
    if (Number.isFinite(n)) return n;
  }
  return 0;
}

/** If the API only sends variants, rebuild option groups from their maps. */
function deriveOptionsFromVariants(
  variants: ProductVariant[],
): ProductOption[] {
  const byName = new Map<string, Set<string>>();

  for (const variant of variants) {
    const opts = variant?.options;
    if (!opts || typeof opts !== "object") continue;
    for (const [name, value] of Object.entries(opts)) {
      if (!name || value == null || value === "") continue;
      if (!byName.has(name)) byName.set(name, new Set());
      byName.get(name)?.add(String(value));
    }
  }

  return [...byName.entries()].map(([name, values]) => ({
    name,
    values: [...values],
  }));
}

function colorsFromOptions(options: ProductOption[]): string[] {
  const colorOption = options.find(
    (option) => option.name.toLowerCase() === "color",
  );
  if (!colorOption) return [];
  return [
    ...new Set(
      colorOption.values
        .map((value) => String(value).trim().toLowerCase())
        .filter((value) => value && KNOWN_COLOR_LIST.includes(value)),
    ),
  ];
}

/** Size option values for the listing Size filter (preserve display casing). */
function sizesFromOptions(options: ProductOption[]): string[] {
  const sizeOption = options.find(
    (option) => option.name.toLowerCase() === "size",
  );
  if (!sizeOption) return [];
  return [
    ...new Set(
      sizeOption.values.map((value) => String(value).trim()).filter(Boolean),
    ),
  ];
}

/**
 * Prefer API sales fields, then local overlay, then a stable id-based fallback
 * (not plain review count — Best Selling should vary across the catalog).
 */
function resolveSalesCount(
  raw: Record<string, unknown>,
  id: unknown,
  reviewCount: number,
): number {
  const fromApi = Number(raw.salesCount ?? raw.unitsSold ?? raw.sold);
  if (Number.isFinite(fromApi) && fromApi >= 0) return Math.floor(fromApi);

  const overlay = PRODUCT_SORT_META[Number(id)];
  if (
    overlay &&
    overlay.salesCount != null &&
    Number.isFinite(overlay.salesCount) &&
    overlay.salesCount >= 0
  ) {
    return Math.floor(overlay.salesCount);
  }

  const n = Number(id) || 0;
  const reviews = Number.isFinite(reviewCount) ? reviewCount : 0;
  return ((n * 37) % 900) + reviews * 12 + 15;
}

/** Prefer API / local `isFeatured`, else a tighter rating/discount heuristic. */
function resolveIsFeatured(
  raw: Record<string, unknown>,
  id: unknown,
  rating: number | null,
  displayDiscount: number,
): boolean {
  if (typeof raw.isFeatured === "boolean") return raw.isFeatured;

  const overlay = PRODUCT_SORT_META[Number(id)];
  if (overlay && typeof overlay.isFeatured === "boolean") {
    return overlay.isFeatured;
  }

  return (rating != null && rating >= 4.5) || displayDiscount >= 20;
}

/** Normalize an API `colors` array into lowercase filter tokens. */
function normalizeColorList(rawColors: unknown): string[] {
  if (!Array.isArray(rawColors)) return [];
  return [
    ...new Set(
      rawColors
        .map((value) =>
          String(value ?? "")
            .trim()
            .toLowerCase(),
        )
        .filter((value) => value && KNOWN_COLOR_LIST.includes(value)),
    ),
  ];
}
