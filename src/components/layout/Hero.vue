<script setup lang="ts">
/**
 * Hero — editorial home-page category slider (all breakpoints).
 * Used on `/` only; category pages use `CategoryBanner.vue` instead.
 *
 * Layout idea (matches the light editorial mock):
 * - Left: serif headline, category copy, explore link
 * - Right: existing `ProductCard` for a product from the active category
 *
 * Slider behavior:
 * - One slide per storefront category that has products in the catalog
 * - Dots + autoplay + mobile swipe change the active slide
 * - Explore CTA opens that category page
 *
 * Vue concepts:
 * - computed() — build slides from the shared catalog + category banners
 * - ref() — active slide index
 * - onMounted / onUnmounted — autoplay timer lifecycle
 * - ProductCard emits — same cart/favorites flow as Recently Viewed
 * - touch events — swipe left/right without blocking vertical page scroll
 */
import { computed, ref, watch, onMounted, onUnmounted } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { ChevronDown } from "@lucide/vue";
import ProductCard from "@/components/product/ProductCard.vue";
import { useProducts } from "@/composables/useProducts";
import { useCart } from "@/composables/useCart";
import { useWishlist } from "@/composables/useWishlist";
import { useToast } from "@/composables/useToast";
import {
  getCategoryBanner,
  storefrontCategoryLabel,
} from "@/utils/categoryGroups";
import { listingTo } from "@/utils/listingRoutes";
import { productDetailsTo } from "@/utils/productRoutes";
import type { Product, ProductVariant } from "@/types/product";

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
const { isFavorite, toggleFavorite } = useWishlist();

const activeIndex = ref(0);
const isPaused = ref(false);

let autoplayId: ReturnType<typeof setInterval> | null = null;
const AUTOPLAY_MS = 4000;

/** Touch swipe tracking (mobile). */
const SWIPE_THRESHOLD_PX = 48;
let swipeStartX = 0;
let swipeStartY = 0;
let swipeActive = false;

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

const activeSlide = computed(() => slides.value[activeIndex.value] ?? null);

const headingId = "hero-heading";

watch(slides, (next) => {
  if (!next.length) {
    activeIndex.value = 0;
    return;
  }
  if (activeIndex.value >= next.length) {
    activeIndex.value = 0;
  }
});

function goToSlide(index: number) {
  if (!slides.value.length) return;
  const max = slides.value.length;
  activeIndex.value = ((index % max) + max) % max;
}

function nextSlide() {
  goToSlide(activeIndex.value + 1);
}

function prevSlide() {
  goToSlide(activeIndex.value - 1);
}

function pause() {
  isPaused.value = true;
}

function resume() {
  isPaused.value = false;
}

function startAutoplay() {
  stopAutoplay();
  autoplayId = setInterval(() => {
    if (!isPaused.value && slides.value.length > 1) nextSlide();
  }, AUTOPLAY_MS);
}

function stopAutoplay() {
  if (autoplayId != null) {
    clearInterval(autoplayId);
    autoplayId = null;
  }
}

onMounted(() => {
  startAutoplay();
});

onUnmounted(() => {
  stopAutoplay();
});

function productLabel(product: Product | null | undefined) {
  return product?.title?.trim() || "Item";
}

function onAddToCart(product: Product, variant: ProductVariant | null = null) {
  if (addToCart(product, 1, variant)) {
    toast.success(`${productLabel(product)} added to cart`);
    return;
  }
  toast.error(`Couldn't add ${productLabel(product)} to cart`);
}

function onGoToCart() {
  router.push({ name: "cart" });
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

/**
 * Mobile swipe: horizontal drag changes slides.
 * Ignore mostly-vertical gestures so the page can still scroll.
 */
function onTouchStart(event: TouchEvent) {
  if (slides.value.length < 2) return;
  const touch = event.changedTouches[0];
  if (!touch) return;
  swipeActive = true;
  swipeStartX = touch.clientX;
  swipeStartY = touch.clientY;
  pause();
}

function onTouchEnd(event: TouchEvent) {
  if (!swipeActive) return;
  swipeActive = false;

  const touch = event.changedTouches[0];
  if (!touch || slides.value.length < 2) {
    resume();
    return;
  }

  const dx = touch.clientX - swipeStartX;
  const dy = touch.clientY - swipeStartY;

  if (Math.abs(dx) >= SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy)) {
    if (dx < 0) nextSlide();
    else prevSlide();
  }

  resume();
}

function onTouchCancel() {
  swipeActive = false;
  resume();
}
</script>

<template>
  <section
    class="hero"
    aria-roledescription="carousel"
    aria-labelledby="hero-heading"
    @mouseenter="pause"
    @mouseleave="resume"
    @focusin="pause"
    @focusout="resume"
  >
    <div class="container hero__outer">
      <div
        class="hero__panel"
        @touchstart.passive="onTouchStart"
        @touchend.passive="onTouchEnd"
        @touchcancel.passive="onTouchCancel"
      >
        <div class="hero__copy">
          <template v-if="activeSlide">
            <div
              class="hero__slide"
              :key="activeSlide.category"
              aria-live="polite"
            >
              <h1 :id="headingId" class="hero__title">
                <span class="hero__title-line">{{
                  activeSlide.titleLine
                }}</span>
                <em class="hero__title-accent">{{
                  activeSlide.titleAccent
                }}</em>
              </h1>
              <p class="hero__description">{{ activeSlide.description }}</p>
            </div>

            <div class="hero__actions">
              <RouterLink
                class="btn btn--link hero__explore"
                :to="activeSlide.to"
              >
                <span>{{ exploreLabel }}</span>
                <ChevronDown :size="16" aria-hidden="true" />
              </RouterLink>
            </div>
          </template>

          <div
            v-else-if="loading"
            class="hero__copy-skeleton"
            aria-hidden="true"
          >
            <span class="hero__skeleton hero__skeleton--edition" />
            <span class="hero__skeleton hero__skeleton--title" />
            <span class="hero__skeleton hero__skeleton--title-short" />
            <span class="hero__skeleton hero__skeleton--copy" />
          </div>
        </div>

        <div class="hero__card-wrap">
          <ProductCard
            v-if="activeSlide"
            :key="activeSlide.product.id"
            class="hero__product-card"
            :product="activeSlide.product"
            :favorited="isFavorite(activeSlide.product.id)"
            :quantity="cartQuantities[activeSlide.product.id] ?? 0"
            @add-to-cart="onAddToCart"
            @go-to-cart="onGoToCart"
            @toggle-favorite="onToggleFavorite"
            @see-all-options="onSeeAllOptions"
          />

          <div
            v-else-if="loading"
            class="hero__card-skeleton"
            aria-hidden="true"
          />
        </div>
      </div>

      <div
        v-if="slides.length > 1"
        class="hero__dots"
        role="tablist"
        aria-label="Hero slides"
      >
        <button
          v-for="(slide, index) in slides"
          :key="`dot-${slide.category}`"
          type="button"
          class="hero__dot"
          :class="{ 'hero__dot--active': index === activeIndex }"
          role="tab"
          :aria-selected="index === activeIndex"
          :aria-label="`Show ${slide.focusLabel} slide`"
          @click="goToSlide(index)"
        />
      </div>
    </div>
  </section>
</template>
