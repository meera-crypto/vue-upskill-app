/** One selectable option group (e.g. Color → Blue, Black). */
export interface ProductOption {
  name: string;
  values: string[];
}

/** One purchasable SKU combination. */
export interface ProductVariant {
  id: string;
  sku: string;
  /** Chosen values for this SKU, e.g. `{ Color: "Blue", Size: "M" }`. */
  options: Record<string, string>;
  price: number;
  stock: number;
  image?: string;
  imageIndex?: number;
}

/** Review entry shaped by `mapDummyProduct`. */
export interface ProductReview {
  rating: number | null;
  comment: string;
  date: string;
  reviewerName: string;
}

/**
 * App product model returned by `mapDummyProduct`.
 * A product *has* options and variants (composition), it is not extended by them.
 */
export interface Product {
  id: string | number;
  title: string;
  /** Alias of title — used by ProductCard templates. */
  name: string;
  slug: string;
  brand: string;
  category: string;
  categoryLabel: string;
  description: string;
  price: number;
  originalPrice: number | null;
  discountPercentage: number;
  rating: number | null;
  reviewCount: number | null;
  salesCount: number;
  createdAt: string | null;
  stock: number;
  images: string[];
  /** Primary (larger) image for cards / tablet+. */
  image: string;
  /** Prefer for narrow viewports via picture/source. */
  thumbnail: string;
  colors: string[];
  sizes: string[];
  options: ProductOption[];
  variants: ProductVariant[];
  isFeatured: boolean;
  reviews: ProductReview[];
  tags: string[];
  sku: string;
  warrantyInformation: string;
  shippingInformation: string;
  returnPolicy: string;
  availabilityStatus: string;
}

export interface VariantOverlay {
  options: ProductOption[];
  variants: ProductVariant[];
}
