<script setup lang="ts">
/**
 * Hero — editorial home-page category slider (all breakpoints).
 * Used on `/` only; category pages use `CategoryBanner.vue` instead.
 *
 * Layout idea (matches the light editorial mock):
 * - Left: serif headline, category copy, explore link
 * - Right: existing `ProductCard` for a product from the active category
 *
 * Slider behavior (Swiper):
 * - One SwiperSlide per storefront category that has products
 * - Fade transition + dots + autoplay + touch swipe
 * - Explore CTA opens that category page
 *
 * Vue concepts:
 * - computed() — build slides from the shared catalog + category banners
 * - Swiper / SwiperSlide — library components; modules passed as props
 * - @swiper / @slideChange — keep a handle for focus pause + heading id
 * - ProductCard emits — same cart/favorites flow as Recently Viewed
 */
import { computed, onMounted, onUnmounted, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { ArrowRight } from "@lucide/vue";
import { Swiper, SwiperSlide } from "swiper/vue";
import { A11y, Autoplay, EffectFade, Pagination } from "swiper/modules";
import ProductCard from "@/components/product/ProductCard.vue";
import { asSwiperHandle, type SwiperHandle } from "@/types/swiper";
import { useProducts } from "@/composables/useProducts";
import { useCart } from "@/composables/useCart";
import { useCartDrawer } from "@/composables/useCartDrawer";
import { useWishlist } from "@/composables/useWishlist";
import { useToast } from "@/composables/useToast";
import {
  getCategoryBanner,
  storefrontCategoryLabel,
} from "@/utils/categoryGroups";
import { listingTo } from "@/utils/listingRoutes";
import { productDetailsTo } from "@/utils/productRoutes";
import type { Product, ProductVariant } from "@/types/product";

import "swiper/css";
import "swiper/css/a11y";
import "swiper/css/effect-fade";
import "swiper/css/pagination";

/** Preferred slide order when those categories exist in the catalog. */
const PREFERRED_SLIDES = ["beauty", "home", "womens", "gadgets"] as const;

const SLIDE_COPY: Record<
  string,
  { titleLine: string; titleAccent: string; focusLabel: string }
> = {
  beauty: {
    titleLine: "Artisanal craft.",
    titleAccent: "Everyday rituals.",
    focusLabel: "Botanical Grooming",
  },
  home: {
    titleLine: "Quiet objects.",
    titleAccent: "Lived-in rooms.",
    focusLabel: "Warm Minimalist Ceramics",
  },
  womens: {
    titleLine: "Soft structure.",
    titleAccent: "Daily ease.",
    focusLabel: "Hand-Stitched Leather",
  },
  gadgets: {
    titleLine: "Clear signal.",
    titleAccent: "Focused sound.",
    focusLabel: "Acoustic Audio",
  },
  furniture: {
    titleLine: "Solid forms.",
    titleAccent: "Gentle spaces.",
    focusLabel: "Furniture",
  },
  kitchen: {
    titleLine: "Honest tools.",
    titleAccent: "Daily cooking.",
    focusLabel: "Kitchen",
  },
  "skin-care": {
    titleLine: "Clean routines.",
    titleAccent: "Quiet glow.",
    focusLabel: "Skin Care",
  },
  mens: {
    titleLine: "Everyday style.",
    titleAccent: "Built to last.",
    focusLabel: "Mens",
  },
};

withDefaults(
  defineProps<{
    exploreLabel?: string;
  }>(),
  {
    exploreLabel: "Explore Curated Collections",
  },
);

const router = useRouter();
const toast = useToast();
const { catalog, loading } = useProducts();
const { cartQuantities, addToCart } = useCart();
const { open: openCartDrawer } = useCartDrawer();
const { isFavorite, toggleFavorite } = useWishlist();

const AUTOPLAY_MS = 4000;
const SWIPE_THRESHOLD_PX = 48;

const swiperModules = [A11y, Autoplay, EffectFade, Pagination];
const swiperInstance = ref<SwiperHandle | null>(null);
const activeIndex = ref(0);
const prefersReducedMotion = ref(false);

let motionQuery: MediaQueryList | null = null;

interface HeroSlide {
  category: string;
  label: string;
  focusLabel: string;
  titleLine: string;
  titleAccent: string;
  description: string;
  product: Product;
  to: ReturnType<typeof listingTo>;
}

/**
 * Build slides from real catalog categories (preferred order first).
 * Each slide needs at least one product so the ProductCard can render.
 */
const slides = computed<HeroSlide[]>(() => {
  const products = catalog.value;
  if (!products.length) return [];

  const byCategory = new Map<string, Product>();
  for (const product of products) {
    const category = product?.category?.trim();
    if (!category || byCategory.has(category)) continue;
    byCategory.set(category, product);
  }

  const ordered = [
    ...PREFERRED_SLIDES.filter((slug) => byCategory.has(slug)),
    ...[...byCategory.keys()].filter(
      (slug) => !(PREFERRED_SLIDES as readonly string[]).includes(slug),
    ),
  ].slice(0, 4);

  return ordered.map((category) => {
    const product = byCategory.get(category)!;
    const banner = getCategoryBanner(category);
    const copy = SLIDE_COPY[category];
    const label = storefrontCategoryLabel(category) || category;

    return {
      category,
      label,
      focusLabel: copy?.focusLabel ?? label,
      titleLine: copy?.titleLine ?? `${label}.`,
      titleAccent: copy?.titleAccent ?? "Chosen for everyday.",
      description:
        banner?.description ??
        `Browse ${label} — filter by brand, price, and more to find what fits.`,
      product,
      to: listingTo({ category }),
    };
  });
});

const headingId = "hero-heading";

const canSlide = computed(() => slides.value.length > 1);

const autoplayOptions = computed(() => {
  if (!canSlide.value || prefersReducedMotion.value) return false;
  return {
    delay: AUTOPLAY_MS,
    disableOnInteraction: false,
    pauseOnMouseEnter: true,
  };
});

const paginationOptions = computed(() => {
  if (!canSlide.value) return false;
  return {
    clickable: true,
    bulletClass: "hero__dot",
    bulletActiveClass: "hero__dot--active",
    renderBullet(index: number, className: string) {
      const label = slides.value[index]?.focusLabel ?? `Slide ${index + 1}`;
      return `<button type="button" class="${className}" aria-label="Show ${label} slide"></button>`;
    },
  };
});

function onSwiper(swiper: unknown) {
  const handle = asSwiperHandle(swiper);
  swiperInstance.value = handle;
  activeIndex.value = handle.realIndex;
}

function onSlideChange(swiper: unknown) {
  activeIndex.value = asSwiperHandle(swiper).realIndex;
}

function pauseAutoplay() {
  swiperInstance.value?.autoplay?.stop();
}

function resumeAutoplay() {
  if (!canSlide.value || prefersReducedMotion.value) return;
  swiperInstance.value?.autoplay?.start();
}

function onMotionPreferenceChange(event: MediaQueryListEvent) {
  prefersReducedMotion.value = event.matches;
  if (event.matches) {
    pauseAutoplay();
  } else {
    resumeAutoplay();
  }
}

onMounted(() => {
  if (typeof window === "undefined" || !window.matchMedia) return;
  motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  prefersReducedMotion.value = motionQuery.matches;
  motionQuery.addEventListener("change", onMotionPreferenceChange);
});

onUnmounted(() => {
  motionQuery?.removeEventListener("change", onMotionPreferenceChange);
  motionQuery = null;
  swiperInstance.value = null;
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
  <section
    class="hero"
    aria-roledescription="carousel"
    aria-labelledby="hero-heading"
    @focusin="pauseAutoplay"
    @focusout="resumeAutoplay"
  >
    <div class="container hero__outer">
      <Swiper
        v-if="slides.length"
        class="hero__swiper"
        :modules="swiperModules"
        effect="fade"
        :fade-effect="{ crossFade: true }"
        :slides-per-view="1"
        :speed="450"
        :threshold="SWIPE_THRESHOLD_PX"
        :allow-touch-move="canSlide"
        :rewind="canSlide"
        :autoplay="autoplayOptions"
        :pagination="paginationOptions"
        :a11y="{
          enabled: true,
          paginationBulletMessage: 'Show slide {{index}}',
        }"
        @swiper="onSwiper"
        @slide-change="onSlideChange"
      >
        <SwiperSlide v-for="(slide, index) in slides" :key="slide.category">
          <div class="hero__panel">
            <div class="hero__copy">
              <div class="hero__slide" aria-live="polite">
                <h1
                  :id="index === activeIndex ? headingId : undefined"
                  class="hero__title"
                >
                  <span class="hero__title-line">{{ slide.titleLine }}</span>
                  <em class="hero__title-accent">{{ slide.titleAccent }}</em>
                </h1>
                <p class="hero__description">{{ slide.description }}</p>
              </div>

              <div class="hero__actions">
                <RouterLink class="btn btn--link hero__explore" :to="slide.to">
                  <span>{{ exploreLabel }}</span>
                  <ArrowRight :size="16" aria-hidden="true" />
                </RouterLink>
              </div>
            </div>

            <div class="hero__card-wrap">
              <ProductCard
                class="hero__product-card"
                :product="slide.product"
                :favorited="isFavorite(slide.product.id)"
                :quantity="cartQuantities[slide.product.id] ?? 0"
                @add-to-cart="onAddToCart"
                @go-to-cart="onGoToCart"
                @toggle-favorite="onToggleFavorite"
                @see-all-options="onSeeAllOptions"
              />
            </div>
          </div>
        </SwiperSlide>
      </Swiper>

      <div v-else-if="loading" class="hero__panel" aria-hidden="true">
        <div class="hero__copy">
          <div class="hero__copy-skeleton">
            <span class="hero__skeleton hero__skeleton--edition" />
            <span class="hero__skeleton hero__skeleton--title" />
            <span class="hero__skeleton hero__skeleton--title-short" />
            <span class="hero__skeleton hero__skeleton--copy" />
          </div>
        </div>
        <div class="hero__card-wrap">
          <div class="hero__card-skeleton" />
        </div>
      </div>
    </div>
  </section>
</template>

<style>
@import "@/assets/styles/components/hero.css";
</style>
