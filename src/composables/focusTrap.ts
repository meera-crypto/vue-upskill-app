/**
 * useFocusTrap — keep Tab focus inside a container while `active` is true.
 *
 * Vue ideas:
 * - `watch` the active flag to move focus in/out
 * - `onUnmounted` cleans document listeners
 * - Escape calls `onEscape` (e.g. close a drawer)
 * - `MaybeRef` lets callers pass a ref, computed, or plain value; `unref` reads it
 *
 * Useful for mobile filter drawers / dialogs (WCAG keyboard access).
 */
import { watch, nextTick, unref, onUnmounted, type MaybeRef } from "vue";

export interface UseFocusTrapOptions {
  onEscape?: () => void;
}

export function useFocusTrap(
  containerSource: MaybeRef<HTMLElement | null | undefined>,
  activeSource: MaybeRef<boolean>,
  options: UseFocusTrapOptions = {},
) {
  const { onEscape } = options;

  /** Element that had focus before the trap activated. */
  let previouslyFocused: HTMLElement | null = null;

  function getFocusable(root: HTMLElement): HTMLElement[] {
    const nodes = root.querySelectorAll(
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    return [...nodes].filter((el): el is HTMLElement => {
      if (!(el instanceof HTMLElement)) return false;
      if (el.hasAttribute("disabled")) return false;
      if (el.getAttribute("aria-hidden") === "true") return false;
      if (el.tabIndex < 0 && el.getAttribute("tabindex") !== "0") {
        /* tabindex="-1" is only for programmatic focus (e.g. the drawer root). */
        return false;
      }
      /* visibility check — avoid offsetParent (null for position:fixed). */
      const style = window.getComputedStyle(el);
      return style.visibility !== "hidden" && style.display !== "none";
    });
  }

  function onKeydown(event: KeyboardEvent) {
    if (!unref(activeSource)) return;

    if (event.key === "Escape") {
      event.preventDefault();
      onEscape?.();
      return;
    }

    if (event.key !== "Tab") return;

    const root = unref(containerSource);
    if (!(root instanceof HTMLElement)) return;

    const focusable = getFocusable(root);
    if (focusable.length === 0) {
      event.preventDefault();
      root.focus();
      return;
    }

    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    const focusedEl = document.activeElement;

    if (event.shiftKey) {
      if (focusedEl === first || !root.contains(focusedEl)) {
        event.preventDefault();
        last.focus();
      }
      return;
    }

    if (focusedEl === last || !root.contains(focusedEl)) {
      event.preventDefault();
      first.focus();
    }
  }

  async function activate() {
    const root = unref(containerSource);
    if (!(root instanceof HTMLElement)) return;

    previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    await nextTick();
    const focusable = getFocusable(root);
    (focusable[0] ?? root).focus();
    document.addEventListener("keydown", onKeydown);
  }

  function deactivate() {
    document.removeEventListener("keydown", onKeydown);
    if (
      previouslyFocused instanceof HTMLElement &&
      document.contains(previouslyFocused)
    ) {
      previouslyFocused.focus();
    }
    previouslyFocused = null;
  }

  // flush: "post" waits until v-if / Teleport painted so template refs exist
  // (pre-flush would still see null).
  watch(
    () => Boolean(unref(activeSource)),
    (isActive) => {
      if (isActive) {
        void activate();
      } else {
        deactivate();
      }
    },
    { flush: "post" },
  );

  onUnmounted(() => {
    document.removeEventListener("keydown", onKeydown);
  });
}
