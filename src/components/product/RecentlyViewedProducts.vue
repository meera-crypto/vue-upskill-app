<script setup lang="ts">
/**
 * Recently viewed — product row using shared ProductCarousel (Swiper).
 *
 * Vue concepts:
 * - Reads shared state from `useRecentlyViewed` (module-scope ref)
 * - Optional `excludeId` hides the product you're already viewing
 * - Owns cart / favorites / toast handlers so parents only drop it in
 * - Each item is a SwiperSlide; arrows / layout come from ProductCarousel
 */
import { computed } from "vue";
import { useRouter } from "vue-router";
import { SwiperSlide } from "swiper/vue";
import ProductCard from "@/components/product/ProductCard.vue";
import ProductCarousel from "@/components/product/ProductCarousel.vue";
import { useCart } from "@/composables/useCart";
import { useCartDrawer } from "@/composables/useCartDrawer";
import { useWishlist } from "@/composables/useWishlist";
import { useRecentlyViewed } from "@/composables/useRecentlyViewed";
import { useToast } from "@/composables/useToast";
import { productDetailsTo } from "@/utils/productRoutes";
import type { Product, ProductVariant } from "@/types/product";

const props = withDefaults(
  defineProps<{
    /** Hide this product from the row (details page: current item). */
    excludeId?: number | string | null;
    /** Extra class on the carousel section (e.g. product-carousel--details). */
    sectionClass?: string;
  }>(),
  {
    excludeId: null,
    sectionClass: "",
  },
);

const router = useRouter();
const toast = useToast();
const { cartQuantities, addToCart } = useCart();
const { open: openCartDrawer } = useCartDrawer();
const { isFavorite, toggleFavorite } = useWishlist();
const { recentlyViewed } = useRecentlyViewed();

const products = computed(() => {
  if (props.excludeId == null || props.excludeId === "") {
    return recentlyViewed.value;
  }
  return recentlyViewed.value.filter(
    (item) => String(item.id) !== String(props.excludeId),
  );
});

function productLabel(product: Product | null | undefined) {
  return product?.title?.trim() || "Item";
}

function onAddToCart(product: Product, variant: ProductVariant | null = null) {
  if (addToCart(product, 1, variant)) {
    openCartDrawer();
    return;
  }
  toast.error(`Couldn't add ${productLabel(product)} to cart`);
}

function onGoToCart() {
  openCartDrawer();
}

function onToggleFavorite(product: Product) {
  const result = toggleFavorite(product);
  if (result === "added") {
    toast.favorite(`${productLabel(product)} added to favorites`);
  } else if (result === "removed") {
    toast.favorite(`${productLabel(product)} removed from favorites`);
  }
}

function onSeeAllOptions(product: Product) {
  if (!product?.id) return;
  router.push(productDetailsTo(product));
}
</script>

<template>
  <ProductCarousel
    v-if="products.length"
    title="Recently viewed"
    heading-id="recently-viewed-heading"
    list-label="Recently viewed products"
    :watch-key="products.length"
    :section-class="sectionClass"
  >
    <SwiperSlide
      v-for="item in products"
      :key="item.id"
      class="product-carousel__item"
    >
      <ProductCard
        :product="item"
        :favorited="isFavorite(item.id)"
        :quantity="cartQuantities[item.id] ?? 0"
        @add-to-cart="onAddToCart"
        @go-to-cart="onGoToCart"
        @toggle-favorite="onToggleFavorite"
        @see-all-options="onSeeAllOptions"
      />
    </SwiperSlide>
  </ProductCarousel>
</template>
