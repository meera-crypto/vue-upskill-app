/**
 * productService — talks to DummyJSON and returns data ready for Vue.
 *
 * Mapping lives in `@/utils/productModel`; search matching in
 * `@/utils/productSearch` (client-side over the loaded catalog).
 *
 * Docs: https://dummyjson.com/docs/products
 */

import type { Product } from "@/types/product";
import {
  mapDummyProduct,
  mapDummyProductsResponse,
} from "@/utils/productModel";

/**
 * API origin from `.env` (`VITE_BASE_URL`). Vite only exposes vars prefixed
 * with `VITE_` to client code via `import.meta.env` (inlined at dev/build time).
 * Trailing slashes are stripped so paths like `/products` stay valid.
 *
 * Fallback keeps DummyJSON working if `.env` was missing at server start/build;
 * prefer setting `VITE_BASE_URL` and restarting `npm run dev` / rebuilding.
 */
const DEFAULT_API_BASE = "https://dummyjson.com";

const API_BASE = String(import.meta.env.VITE_BASE_URL || DEFAULT_API_BASE)
  .trim()
  .replace(/\/+$/, "");

if (!import.meta.env.VITE_BASE_URL && import.meta.env.DEV) {
  console.warn(
    "[productService] VITE_BASE_URL is missing — using DummyJSON default. Copy `.env.example` to `.env` and restart the dev server.",
  );
}

/** Loose DummyJSON list payload (only fields we read). */
interface DummyProductsPayload {
  products?: unknown[];
  total?: unknown;
  skip?: unknown;
  limit?: unknown;
}

export interface ProductCatalogResult {
  products: Product[];
  total: number;
}

async function request(
  path: string,
  options: { signal?: AbortSignal } = {},
): Promise<unknown> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { Accept: "application/json" },
    signal: options.signal,
  });

  if (!response.ok) {
    throw new Error(`Could not load products (${response.status}).`);
  }

  return response.json() as Promise<unknown>;
}

function asProductsPayload(data: unknown): DummyProductsPayload {
  if (!data || typeof data !== "object") return {};
  return data as DummyProductsPayload;
}

/** Load the full DummyJSON catalog (~194 items) for client-side search/filters. */
export async function fetchCatalog({
  signal,
}: {
  signal?: AbortSignal;
} = {}): Promise<ProductCatalogResult> {
  const data = asProductsPayload(
    await request(`/products?limit=250`, { signal }),
  );
  const products = mapDummyProductsResponse(data);

  return {
    products,
    total: typeof data.total === "number" ? data.total : products.length,
  };
}

/** Fetch a single product by id. */
export async function fetchProductById(
  id: number | string,
  { signal }: { signal?: AbortSignal } = {},
): Promise<Product> {
  const data = await request(`/products/${encodeURIComponent(id)}`, {
    signal,
  });
  return mapDummyProduct(
    data && typeof data === "object" ? (data as Record<string, unknown>) : {},
  );
}
