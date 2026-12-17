<script setup lang="ts">
/**
 * ProductGallery — thumbs + main stage (Swiper), desktop hover zoom, favorite.
 *
 * Vue idea: the details page used to own all of this state inline. Extracting
 * it keeps ProductDetailsPage as an orchestrator (load product → pass props).
 *
 * Swiper concepts:
 * - Main Swiper shows one image; thumbs Swiper uses the Thumbs module
 * - Navigation arrows bind via template refs (scoped to this gallery)
 * - `variantImageIndex` / product change → `slideTo`
 */
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from "vue";
import { ChevronLeft, ChevronRight, Heart } from "@lucide/vue";
import { Swiper, SwiperSlide } from "swiper/vue";
import {
  A11y,
  FreeMode,
  Navigation,
  Thumbs,
} from "swiper/modules";
import { PRODUCT_IMAGE_FALLBACK } from "@/utils/productModel";
import { asSwiperHandle, type SwiperHandle } from "@/types/swiper";

import type { Product } from "@/types/product";

import "swiper/css";
import "swiper/css/a11y";
import "swiper/css/free-mode";
import "swiper/css/navigation";
import "swiper/css/thumbs";

const props = withDefaults(
  defineProps<{
    product: Product;
    displayName?: string;
    favorited?: boolean;
    /**
     * When a selected variant maps to a gallery frame, the parent passes
     * that index so the stage jumps without owning gallery state.
     */
    variantImageIndex?: number | null;
  }>(),
  {
    displayName: "Product",
    favorited: false,
    variantImageIndex: null,
  },
);

const emit = defineEmits<{
  "toggle-favorite": [];
}>();

const selectedImageIndex = ref(0);
const mainSwiper = ref<SwiperHandle | null>(null);
const thumbsSwiper = ref<SwiperHandle | null>(null);

const mainPrevEl = useTemplateRef<HTMLButtonElement>("mainPrevEl");
const mainNextEl = useTemplateRef<HTMLButtonElement>("mainNextEl");
const thumbsPrevEl = useTemplateRef<HTMLButtonElement>("thumbsPrevEl");
const thumbsNextEl = useTemplateRef<HTMLButtonElement>("thumbsNextEl");
const navigationReady = ref(false);

const isZooming = ref(false);
const lensStyle = ref<Record<string, string>>({});
const zoomResultStyle = ref<Record<string, string>>({});
const ZOOM_LEVEL = 2;
const ZOOM_RESULT_SCALE = 0.65;

const galleryModules = [A11y, FreeMode, Navigation, Thumbs];

const images = computed(() => {
  const list = Array.isArray(props.product?.images)
    ? props.product.images.filter(
        (url: unknown) => typeof url === "string" && url.length > 0,
      )
    : [];
  return list.length > 0 ? list : [PRODUCT_IMAGE_FALLBACK];
});

const imagesCount = computed(() => images.value.length);
const canShowGalleryArrows = computed(() => imagesCount.value > 1);

const activeImage = computed(
  () => images.value[selectedImageIndex.value] ?? images.value[0],
);

const mainNavigation = computed(() => {
  if (!navigationReady.value || !canShowGalleryArrows.value) return false;
  return {
    prevEl: mainPrevEl.value,
    nextEl: mainNextEl.value,
  };
});

const thumbsNavigation = computed(() => {
  if (!navigationReady.value || !canShowGalleryArrows.value) return false;
  return {
    prevEl: thumbsPrevEl.value,
    nextEl: thumbsNextEl.value,
  };
});

const thumbsOptions = computed(() => {
  if (!thumbsSwiper.value) return undefined;
  return {
    swiper: thumbsSwiper.value as never,
    slideThumbActiveClass: "product-details__thumb-slide--active",
    autoScrollOffset: 1,
  };
});

function clearZoom() {
  isZooming.value = false;
  lensStyle.value = {};
  zoomResultStyle.value = {};
}

function onMainSwiper(swiper: unknown) {
  const handle = asSwiperHandle(swiper);
  mainSwiper.value = handle;
  selectedImageIndex.value = handle.activeIndex;
}

function onThumbsSwiper(swiper: unknown) {
  thumbsSwiper.value = asSwiperHandle(swiper);
}

function onMainSlideChange(swiper: unknown) {
  selectedImageIndex.value = asSwiperHandle(swiper).activeIndex;
  clearZoom();
}

async function slideToImage(index: number) {
  if (index < 0 || index >= images.value.length) return;
  selectedImageIndex.value = index;
  await nextTick();
  mainSwiper.value?.slideTo(index);
}

watch(
  () => props.product?.id,
  async () => {
    clearZoom();
    selectedImageIndex.value = 0;
    await nextTick();
    mainSwiper.value?.slideTo(0, 0);
    mainSwiper.value?.update();
    thumbsSwiper.value?.update();
  },
);

watch(
  () => props.variantImageIndex,
  (index) => {
    if (index == null) return;
    if (Number.isFinite(index) && index >= 0 && index < images.value.length) {
      void slideToImage(index);
    }
  },
);

watch(activeImage, (url) => {
  if (!isZooming.value) return;
  if (!url) {
    clearZoom();
    return;
  }
  zoomResultStyle.value = {
    ...zoomResultStyle.value,
    backgroundImage: `url(${JSON.stringify(url)})`,
  };
});

onMounted(() => {
  navigationReady.value = true;
});

function onImageError(event: Event) {
  const img = event.target as HTMLImageElement;
  if (img.src !== PRODUCT_IMAGE_FALLBACK) {
    img.src = PRODUCT_IMAGE_FALLBACK;
  }
}

function canUseImageZoom() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia(
      "(hover: hover) and (pointer: fine) and (min-width: 1024px)",
    ).matches
  );
}

function isGalleryChromeTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(".product-details__gallery-arrow") ||
      target.closest(".product-details__favorite"),
  );
}

function onZoomEnter(event: MouseEvent) {
  if (!canUseImageZoom()) return;
  if (isGalleryChromeTarget(event.target)) return;
  isZooming.value = true;
}

function onZoomLeave() {
  clearZoom();
}

function onZoomMove(event: MouseEvent) {
  if (!canUseImageZoom()) return;

  if (isGalleryChromeTarget(event.target)) {
    isZooming.value = false;
    return;
  }

  const stage = event.currentTarget as HTMLElement;
  const rect = stage.getBoundingClientRect();
  const resultW = rect.width * ZOOM_RESULT_SCALE;
  const resultH = rect.height * ZOOM_RESULT_SCALE;
  const lensW = resultW / ZOOM_LEVEL;
  const lensH = resultH / ZOOM_LEVEL;

  const lensX = Math.max(
    0,
    Math.min(event.clientX - rect.left - lensW / 2, rect.width - lensW),
  );
  const lensY = Math.max(
    0,
    Math.min(event.clientY - rect.top - lensH / 2, rect.height - lensH),
  );

  lensStyle.value = {
    width: `${lensW}px`,
    height: `${lensH}px`,
    left: `${lensX}px`,
    top: `${lensY}px`,
  };

  zoomResultStyle.value = {
    width: `${resultW}px`,
    height: `${resultH}px`,
    backgroundImage: `url(${JSON.stringify(activeImage.value)})`,
    backgroundRepeat: "no-repeat",
    backgroundSize: `${rect.width * ZOOM_LEVEL}px ${rect.height * ZOOM_LEVEL}px`,
    backgroundPosition: `-${lensX * ZOOM_LEVEL}px -${lensY * ZOOM_LEVEL}px`,
  };
  isZooming.value = true;
}
</script>

<template>
  <section class="product-details__gallery" aria-label="Product images">
    <div v-if="images.length > 1" class="product-details__thumbs-viewport">
      <Swiper
        class="product-details__thumbs"
        :modules="galleryModules"
        slides-per-view="auto"
        :space-between="12"
        :free-mode="true"
        :watch-slides-progress="true"
        :watch-overflow="true"
        :navigation="thumbsNavigation"
        :breakpoints="{
          1024: {
            direction: 'vertical',
            slidesPerView: 'auto',
            spaceBetween: 12,
          },
        }"
        :a11y="{ enabled: true }"
        aria-label="More images"
        @swiper="onThumbsSwiper"
      >
        <SwiperSlide
          v-for="(url, index) in images"
          :key="`${url}-${index}`"
          class="product-details__thumb-slide"
        >
          <div class="product-details__thumb" :data-thumb-index="index">
            <img
              :src="url"
              :alt="`${displayName} thumbnail ${index + 1}`"
              width="72"
              height="72"
              loading="lazy"
              @error="onImageError"
            />
          </div>
        </SwiperSlide>
      </Swiper>

      <button
        ref="thumbsPrevEl"
        type="button"
        class="product-details__thumbs-arrow product-details__thumbs-arrow--prev"
        aria-label="Scroll thumbnails left"
      >
        <ChevronLeft :size="22" aria-hidden="true" />
      </button>
      <button
        ref="thumbsNextEl"
        type="button"
        class="product-details__thumbs-arrow product-details__thumbs-arrow--next"
        aria-label="Scroll thumbnails right"
      >
        <ChevronRight :size="22" aria-hidden="true" />
      </button>
    </div>

    <div
      class="product-details__stage"
      @mouseenter="onZoomEnter"
      @mousemove="onZoomMove"
      @mouseleave="onZoomLeave"
    >
      <Swiper
        class="product-details__main-swiper"
        :modules="galleryModules"
        :slides-per-view="1"
        :space-between="0"
        :allow-touch-move="canShowGalleryArrows"
        :navigation="mainNavigation"
        :thumbs="thumbsOptions"
        :a11y="{
          enabled: true,
          prevSlideMessage: 'Previous image',
          nextSlideMessage: 'Next image',
        }"
        @swiper="onMainSwiper"
        @slide-change="onMainSlideChange"
      >
        <SwiperSlide v-for="(url, index) in images" :key="`${url}-${index}`">
          <img
            class="product-details__image"
            :src="url"
            :alt="displayName"
            width="500"
            height="500"
            @error="onImageError"
          />
        </SwiperSlide>
      </Swiper>

      <div
        v-show="isZooming"
        class="product-details__lens"
        :style="lensStyle"
        aria-hidden="true"
      />

      <button
        v-if="canShowGalleryArrows"
        ref="mainPrevEl"
        type="button"
        class="product-details__gallery-arrow product-details__gallery-arrow--prev"
        aria-label="Previous image"
      >
        <ChevronLeft :size="24" aria-hidden="true" />
      </button>
      <button
        v-if="canShowGalleryArrows"
        ref="mainNextEl"
        type="button"
        class="product-details__gallery-arrow product-details__gallery-arrow--next"
        aria-label="Next image"
      >
        <ChevronRight :size="24" aria-hidden="true" />
      </button>

      <button
        type="button"
        class="product-details__favorite"
        :class="{ 'product-details__favorite--active': favorited }"
        :aria-label="favorited ? 'Remove from favorites' : 'Add to favorites'"
        :aria-pressed="favorited"
        @click="emit('toggle-favorite')"
      >
        <Heart
          :size="22"
          :fill="favorited ? 'currentColor' : 'none'"
          aria-hidden="true"
        />
      </button>
    </div>

    <div
      v-show="isZooming"
      class="product-details__zoom-result"
      :style="zoomResultStyle"
      aria-hidden="true"
    />
  </section>
</template>
