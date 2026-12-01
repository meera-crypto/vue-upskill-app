/**
 * useHorizontalScroll — overflow arrows for a horizontal scroller.
 *
 * Pass a template ref to the scrollable element. Returns:
 * - canOverflow / canScrollLeft / canScrollRight — for showing arrows
 * - scrollByDirection(-1 | 1) — smooth scroll about ¾ of the viewport
 *
 * `watchKey` is any reactive value that changes when the list should
 * remeasure (e.g. product count). Vue idea: `unref` reads a ref or
 * computed the same way.
 *
 * Used by ProductCarousel so Similar products and Recently viewed share
 * one scroll implementation.
 */
import {
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  unref,
  watch,
  type MaybeRef,
  type Ref,
} from "vue";

export type ScrollDirection = -1 | 1;

export function useHorizontalScroll(
  scrollEl: Readonly<Ref<HTMLElement | null | undefined>>,
  watchKey: MaybeRef<unknown>,
) {
  const canOverflow = ref(false);
  const canScrollLeft = ref(false);
  const canScrollRight = ref(false);

  let resizeObserver: ResizeObserver | null = null;
  let boundScrollEl: HTMLElement | null = null;

  function updateScrollState() {
    const el = scrollEl.value;
    if (!el) {
      canOverflow.value = false;
      canScrollLeft.value = false;
      canScrollRight.value = false;
      return;
    }

    const maxScroll = el.scrollWidth - el.clientWidth;
    canOverflow.value = maxScroll > 1;
    canScrollLeft.value = el.scrollLeft > 1;
    canScrollRight.value = maxScroll > 1 && el.scrollLeft < maxScroll - 1;
  }

  function scrollByDirection(direction: ScrollDirection) {
    const el = scrollEl.value;
    if (!el) return;
    const amount = Math.max(el.clientWidth * 0.75, 240);
    el.scrollBy({ left: direction * amount, behavior: "smooth" });
  }

  function bindScrollObservers() {
    if (boundScrollEl) {
      boundScrollEl.removeEventListener("scroll", updateScrollState);
    }
    resizeObserver?.disconnect();
    resizeObserver = null;

    const el = scrollEl.value;
    boundScrollEl = el ?? null;
    if (!el) {
      updateScrollState();
      return;
    }

    el.addEventListener("scroll", updateScrollState, { passive: true });
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        updateScrollState();
      });
      resizeObserver.observe(el);
    }
    updateScrollState();
  }

  async function refreshScroll() {
    await nextTick();
    bindScrollObservers();
    requestAnimationFrame(() => {
      updateScrollState();
    });
  }

  watch(
    () => unref(watchKey),
    () => {
      void refreshScroll();
    },
  );

  onMounted(() => {
    window.addEventListener("resize", updateScrollState);
    void refreshScroll();
  });

  onUnmounted(() => {
    resizeObserver?.disconnect();
    boundScrollEl?.removeEventListener("scroll", updateScrollState);
    boundScrollEl = null;
    window.removeEventListener("resize", updateScrollState);
  });

  return {
    canOverflow,
    canScrollLeft,
    canScrollRight,
    scrollByDirection,
  };
}
