<script setup lang="ts">
/**
 * ProductQuickViewDialog — modal preview from the card Eye button.
 *
 * Variant / purchase readiness comes from `useVariantSelection` — the same
 * composable the details page uses — so option rules stay in one place.
 */
import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  useTemplateRef,
  watch,
} from "vue";
import { RouterLink } from "vue-router";
import { ChevronLeft, ChevronRight, Heart, X } from "@lucide/vue";
import { Swiper, SwiperSlide } from "swiper/vue";
import { A11y, Navigation } from "swiper/modules";
import {
  PRODUCT_IMAGE_FALLBACK,
  hasValidDiscount,
} from "@/utils/productModel";
import { asSwiperHandle, type SwiperHandle } from "@/types/swiper";
import { productDetailsTo } from "@/utils/productRoutes";
import { getProductRatingProps } from "@/utils/ratingBadge";
import { useCart } from "@/composables/useCart";
import { useToast } from "@/composables/useToast";
import { useFocusTrap } from "@/composables/focusTrap";
import { useVariantSelection } from "@/composables/useVariantSelection";
import { cartLineKey } from "@/utils/variants";
import ProductPrice from "@/components/product/ProductPrice.vue";
import ProductRating from "@/components/product/ProductRating.vue";
import type { Product, ProductVariant } from "@/types/product";

import "swiper/css";
import "swiper/css/a11y";
import "swiper/css/navigation";

const props = withDefaults(
  defineProps<{
    open?: boolean;
    product: Product;
    favorited?: boolean;
    /** Option map from the card when the dialog opens (may be empty). */
    initialOptions?: Record<string, string>;
  }>(),
  {
    open: false,
    favorited: false,
    initialOptions: () => ({}),
  },
);

const emit = defineEmits<{
  "update:open": [value: boolean];
  "add-to-cart": [product: Product, variant?: ProductVariant | null];
  "go-to-cart": [product: Product];
  "toggle-favorite": [product: Product];
}>();

const toast = useToast();
const { isInCart } = useCart();

const dialogEl = ref<HTMLElement | null>(null);
const gallerySwiper = ref<SwiperHandle | null>(null);
const galleryPrevEl = useTemplateRef<HTMLButtonElement>("galleryPrevEl");
const galleryNextEl = useTemplateRef<HTMLButtonElement>("galleryNextEl");
const navigationReady = ref(false);
const galleryModules = [A11y, Navigation];

const isOpen = computed({
  get: () => props.open,
  set: (value: boolean) => emit("update:open", value),
});

useFocusTrap(dialogEl, isOpen, {
  onEscape: close,
});

const {
  selectedOptions,
  hasVariants,
  optionGroups,
  selectionComplete,
  activeVariant,
  productHasStock,
  inStock,
  displayPrice,
  missingOptionNames,
  fewLeft,
  setOptions,
  selectOption,
  optionValueAvailable,
  optionSwatchHex,
  ensureVariantReady,
} = useVariantSelection(() => props.product);

const displayName = computed(
  () => props.product?.title || props.product?.name || "Untitled product",
);

const brandOrCategory = computed(() => {
  const brand =
    typeof props.product?.brand === "string" ? props.product.brand.trim() : "";
  if (brand) return brand;

  const label =
    typeof props.product?.categoryLabel === "string"
      ? props.product.categoryLabel.trim()
      : "";
  if (label) return label;

  const category =
    typeof props.product?.category === "string"
      ? props.product.category.trim()
      : "";
  return category;
});

const description = computed(() => {
  const text = props.product?.description;
  return typeof text === "string" ? text.trim() : "";
});

const showDiscount = computed(() => {
  if (activeVariant.value) return false;
  return hasValidDiscount(props.product);
});

const discountPercentLabel = computed(() => {
  if (!showDiscount.value) return "";
  return `${Math.round(Number(props.product.discountPercentage))}% off`;
});

const ratingProps = computed(() => getProductRatingProps(props.product));

const galleryImages = computed(() => {
  const raw = Array.isArray(props.product?.images) ? props.product.images : [];
  const list: string[] = [];
  for (const entry of raw) {
    if (typeof entry !== "string") continue;
    const url = entry.trim();
    if (url && !list.includes(url)) list.push(url);
  }
  const primary =
    typeof props.product?.image === "string" ? props.product.image.trim() : "";
  if (primary && !list.includes(primary)) list.unshift(primary);
  if (list.length === 0) {
    const thumb =
      typeof props.product?.thumbnail === "string"
        ? props.product.thumbnail.trim()
        : "";
    if (thumb) list.push(thumb);
  }
  return list.length > 0 ? list : [PRODUCT_IMAGE_FALLBACK];
});

const canShowGalleryArrows = computed(() => galleryImages.value.length > 1);

const galleryNavigation = computed(() => {
  if (!navigationReady.value || !canShowGalleryArrows.value) return false;
  return {
    prevEl: galleryPrevEl.value,
    nextEl: galleryNextEl.value,
  };
});

const selectedInCart = computed(() => {
  if (!hasVariants.value) {
    return isInCart(cartLineKey(props.product, null));
  }
  if (!activeVariant.value) return false;
  return isInCart(cartLineKey(props.product, activeVariant.value));
});

const detailsTo = computed(() =>
  productDetailsTo(props.product, {
    selectedOptions: selectedOptions.value,
  }),
);

const stockLabel = computed(() => {
  if (!productHasStock.value) return "Out of stock";
  if (hasVariants.value && !selectionComplete.value) {
    const missing = missingOptionNames.value.join(" and ");
    return missing ? `Select ${missing}` : "Select options";
  }
  if (hasVariants.value && activeVariant.value && !inStock.value) {
    return "This combination is unavailable";
  }
  if (fewLeft.value) return "Only a few left";
  return "In stock";
});

function onGallerySwiper(swiper: unknown) {
  gallerySwiper.value = asSwiperHandle(swiper);
}

async function slideGalleryTo(index: number) {
  if (index < 0 || index >= galleryImages.value.length) return;
  await nextTick();
  gallerySwiper.value?.slideTo(index);
}

watch(
  () => props.open,
  async (open) => {
    if (open) {
      setOptions(props.initialOptions || {});
      document.body.style.overflow = "hidden";
      await nextTick();
      navigationReady.value = true;
      gallerySwiper.value?.slideTo(0, 0);
      gallerySwiper.value?.update();
      return;
    }
    navigationReady.value = false;
    gallerySwiper.value = null;
    document.body.style.overflow = "";
  },
);

watch(
  () => props.product?.id,
  () => {
    if (props.open) {
      setOptions(props.initialOptions || {});
      void slideGalleryTo(0);
    }
  },
);

watch(activeVariant, (variant) => {
  if (!variant || !props.open) return;
  const index = Number(variant.imageIndex);
  if (
    Number.isFinite(index) &&
    index >= 0 &&
    index < galleryImages.value.length
  ) {
    void slideGalleryTo(index);
    return;
  }
  const variantImage =
    typeof variant.image === "string" ? variant.image.trim() : "";
  if (!variantImage) return;
  const match = galleryImages.value.indexOf(variantImage);
  if (match >= 0) void slideGalleryTo(match);
});

onMounted(() => {
  if (props.open) navigationReady.value = true;
});

onUnmounted(() => {
  document.body.style.overflow = "";
});

function close() {
  isOpen.value = false;
}

function onBackdropClick(event: MouseEvent) {
  if (event.target === event.currentTarget) close();
}

function onImageError(event: Event) {
  const img = event.target as HTMLImageElement;
  if (img.src !== PRODUCT_IMAGE_FALLBACK) {
    img.src = PRODUCT_IMAGE_FALLBACK;
  }
}

function onAddToCart() {
  if (!productHasStock.value) return;

  const ready = ensureVariantReady();
  if (!ready.ok) {
    toast.info(ready.message);
    return;
  }

  if (hasVariants.value) {
    emit("add-to-cart", props.product, activeVariant.value);
    return;
  }

  emit("add-to-cart", props.product);
}

function onCartCta() {
  if (selectedInCart.value) {
    emit("go-to-cart", props.product);
    close();
    return;
  }
  onAddToCart();
}

function onToggleFavorite() {
  emit("toggle-favorite", props.product);
}

function onViewDetails() {
  close();
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="quick-view"
      role="presentation"
      @click="onBackdropClick"
    >
      <div
        ref="dialogEl"
        class="quick-view__dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-view-title"
        tabindex="-1"
      >
        <button
          type="button"
          class="quick-view__close"
          aria-label="Close quick view"
          @click="close"
        >
          <X :size="22" aria-hidden="true" />
        </button>

        <div class="quick-view__main">
          <div class="quick-view__media">
            <Swiper
              class="quick-view__gallery"
              :modules="galleryModules"
              :slides-per-view="1"
              :allow-touch-move="canShowGalleryArrows"
              :navigation="galleryNavigation"
              :a11y="{
                enabled: true,
                prevSlideMessage: 'Previous image',
                nextSlideMessage: 'Next image',
              }"
              @swiper="onGallerySwiper"
            >
              <SwiperSlide
                v-for="(url, index) in galleryImages"
                :key="`${url}-${index}`"
              >
                <img
                  class="quick-view__image"
                  :src="url"
                  :alt="displayName"
                  width="360"
                  height="360"
                  @error="onImageError"
                />
              </SwiperSlide>
            </Swiper>
            <template v-if="canShowGalleryArrows">
              <button
                ref="galleryPrevEl"
                type="button"
                class="quick-view__gallery-arrow quick-view__gallery-arrow--prev"
                aria-label="Previous image"
              >
                <ChevronLeft :size="24" aria-hidden="true" />
              </button>
              <button
                ref="galleryNextEl"
                type="button"
                class="quick-view__gallery-arrow quick-view__gallery-arrow--next"
                aria-label="Next image"
              >
                <ChevronRight :size="24" aria-hidden="true" />
              </button>
            </template>
          </div>

          <div class="quick-view__body">
            <div class="quick-view__meta">
              <p v-if="brandOrCategory" class="quick-view__brand">
                {{ brandOrCategory }}
              </p>
              <p class="quick-view__stock" role="status">{{ stockLabel }}</p>
            </div>

            <div class="quick-view__title-row">
              <h2 id="quick-view-title" class="quick-view__title">
                {{ displayName }}
              </h2>
              <button
                type="button"
                class="quick-view__favorite"
                :class="{ 'quick-view__favorite--active': favorited }"
                :aria-label="
                  favorited ? 'Remove from favorites' : 'Add to favorites'
                "
                :aria-pressed="favorited"
                @click="onToggleFavorite"
              >
                <Heart
                  :size="20"
                  :fill="favorited ? 'currentColor' : 'none'"
                  aria-hidden="true"
                />
              </button>
            </div>

            <p v-if="description" class="quick-view__description">
              {{ description }}
            </p>

            <div
              v-if="hasVariants"
              class="quick-view__variants"
              aria-label="Product options"
            >
              <div
                v-for="group in optionGroups"
                :key="group.name"
                class="quick-view__option-group"
              >
                <p
                  class="quick-view__option-label"
                  :id="`quick-view-option-${group.name}`"
                >
                  {{ group.name }}
                  <span
                    v-if="selectedOptions[group.name]"
                    class="quick-view__option-value"
                  >
                    {{ selectedOptions[group.name] }}
                  </span>
                </p>
                <div
                  class="quick-view__option-values"
                  role="group"
                  :aria-labelledby="`quick-view-option-${group.name}`"
                >
                  <button
                    v-for="value in group.values"
                    :key="`${group.name}-${value}`"
                    type="button"
                    class="quick-view__option"
                    :class="{
                      'quick-view__option--selected':
                        selectedOptions[group.name] === value,
                      'quick-view__option--swatch': !!optionSwatchHex(
                        group.name,
                        value,
                      ),
                      'quick-view__option--unavailable': !optionValueAvailable(
                        group.name,
                        value,
                      ),
                    }"
                    :style="
                      optionSwatchHex(group.name, value)
                        ? { '--swatch': optionSwatchHex(group.name, value) }
                        : undefined
                    "
                    :aria-pressed="selectedOptions[group.name] === value"
                    :aria-label="`${group.name} ${value}`"
                    :title="
                      optionValueAvailable(group.name, value)
                        ? value
                        : `${value} unavailable`
                    "
                    @click="selectOption(group.name, value)"
                  >
                    <span
                      v-if="optionSwatchHex(group.name, value)"
                      class="quick-view__swatch"
                      aria-hidden="true"
                    />
                    <span v-else>{{ value }}</span>
                  </button>
                </div>
              </div>
            </div>

            <ProductRating v-if="ratingProps" v-bind="ratingProps" />

            <ProductPrice
              :price="displayPrice"
              :original-price="product.originalPrice"
              :show-discount="showDiscount"
              :discount-percent-label="discountPercentLabel"
            />
          </div>
        </div>

        <div class="quick-view__actions">
          <button
            v-if="productHasStock"
            type="button"
            class="btn btn--primary quick-view__cart"
            @click="onCartCta"
          >
            {{ selectedInCart ? "Go to cart" : "Add to cart" }}
          </button>
          <RouterLink
            :to="detailsTo"
            class="btn btn--link quick-view__details"
            @click="onViewDetails"
          >
            View full details
          </RouterLink>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style>
@import "@/assets/styles/components/quick-view-dialog.css";
</style>
