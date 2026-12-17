/**
 * Minimal Swiper instance surface we call from Vue components.
 *
 * Swiper v14’s full `Swiper` type is recursive (controller ↔ instance) and
 * often fails `vue-tsc` when stored in a ref and methods like `update()`
 * are called. This handle keeps call sites typed without that recursion.
 */
export type SwiperHandle = {
  activeIndex: number;
  realIndex: number;
  isBeginning: boolean;
  isEnd: boolean;
  params: Record<string, unknown>;
  update: () => void;
  slideTo: (index: number, speed?: number) => void;
  navigation?: {
    init?: () => void;
    update?: () => void;
  };
  autoplay?: {
    stop: () => void;
    start: () => void;
  };
};

/** Cast the `@swiper` callback payload to our handle. */
export function asSwiperHandle(swiper: unknown): SwiperHandle {
  return swiper as SwiperHandle;
}
