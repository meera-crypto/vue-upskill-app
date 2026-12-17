<script setup lang="ts">
/**
 * ProductCarousel — shared horizontal product row (Swiper).
 *
 * Used by Similar products and Recently viewed so both share the same
 * markup, CSS classes (`product-carousel__*`), and swipe/arrow behavior.
 *
 * Vue concepts:
 * - Default slot: parent renders each `<SwiperSlide class="product-carousel__item">`
 * - Swiper Navigation — Lucide arrows via template refs (not global class selectors)
 * - `watchKey` calls `swiper.update()` when the list contents change
 */
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from "vue";
import { ChevronLeft, ChevronRight } from "@lucide/vue";
import { Swiper } from "swiper/vue";
import { A11y, FreeMode, Navigation } from "swiper/modules";
import { asSwiperHandle, type SwiperHandle } from "@/types/swiper";

import "swiper/css";
import "swiper/css/a11y";
import "swiper/css/free-mode";
import "swiper/css/navigation";

const props = withDefaults(
  defineProps<{
    /** Section heading text. */
    title: string;
    /** Unique id for the heading (aria-labelledby). */
    headingId: string;
    /** Accessible name for the slide list. */
    listLabel: string;
    /**
     * Any value that changes when items change (e.g. product count).
     * Triggers a Swiper update so arrows/overflow stay correct.
     */
    watchKey?: string | number | boolean;
    /** Extra classes on the section (e.g. product-carousel--details). */
    sectionClass?: string;
  }>(),
  {
    watchKey: 0,
    sectionClass: "",
  },
);

const swiperModules = [A11y, FreeMode, Navigation];
const swiperInstance = ref<SwiperHandle | null>(null);
const prevEl = useTemplateRef<HTMLButtonElement>("prevEl");
const nextEl = useTemplateRef<HTMLButtonElement>("nextEl");
/** Set after mount so Navigation can bind to real button elements. */
const navigationReady = ref(false);

const prevLabel = computed(() => `Scroll ${props.listLabel} left`);
const nextLabel = computed(() => `Scroll ${props.listLabel} right`);

const navigationOptions = computed(() => {
  if (!navigationReady.value) return false;
  return {
    prevEl: prevEl.value,
    nextEl: nextEl.value,
  };
});

function onSwiper(swiper: unknown) {
  swiperInstance.value = asSwiperHandle(swiper);
}

async function refreshSwiper() {
  await nextTick();
  swiperInstance.value?.update();
  swiperInstance.value?.navigation?.update?.();
}

watch(
  () => props.watchKey,
  () => {
    void refreshSwiper();
  },
);

onMounted(() => {
  navigationReady.value = true;
});
</script>

<template>
  <section
    class="product-carousel"
    :class="sectionClass"
    :aria-labelledby="headingId"
  >
    <h2 :id="headingId" class="product-carousel__title">
      {{ title }}
    </h2>

    <div class="product-carousel__viewport">
      <Swiper
        class="product-carousel__list"
        :modules="swiperModules"
        slides-per-view="auto"
        :space-between="20"
        :free-mode="true"
        :watch-overflow="true"
        :navigation="navigationOptions"
        :a11y="{
          enabled: true,
          prevSlideMessage: prevLabel,
          nextSlideMessage: nextLabel,
        }"
        :aria-label="listLabel"
        @swiper="onSwiper"
      >
        <slot />
      </Swiper>

      <button
        ref="prevEl"
        type="button"
        class="product-carousel__arrow product-carousel__arrow--prev"
        :aria-label="prevLabel"
      >
        <ChevronLeft :size="24" aria-hidden="true" />
      </button>

      <button
        ref="nextEl"
        type="button"
        class="product-carousel__arrow product-carousel__arrow--next"
        :aria-label="nextLabel"
      >
        <ChevronRight :size="24" aria-hidden="true" />
      </button>
    </div>
  </section>
</template>

<style>
@import "@/assets/styles/components/product-carousel.css";
</style>
