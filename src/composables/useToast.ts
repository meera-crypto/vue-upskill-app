/**
 * useToast — shared toast queue for short action feedback.
 *
 * Vue idea: refs declared at module scope are shared by every caller of
 * useToast(). That gives us a tiny global store without Pinia — any
 * component can call `toast.success('…')`, and ToastContainer reads
 * the same `toasts` list to render them.
 *
 * Types: success (e.g. moved to cart), info (hints / removals), favorite
 * (wishlist toggle), error (add-to-cart rejected). Successful “Add to cart”
 * opens the cart offcanvas instead of a success toast. ToastContainer uses
 * aria-live so screen readers announce updates (requirements §6).
 */
import { ref } from "vue";

export type ToastType = "success" | "error" | "info" | "favorite";

export interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

export interface ToastShowOptions {
  type?: ToastType;
  duration?: number;
}

export type ToastMessageOptions = Omit<ToastShowOptions, "type">;

/** Shared reactive list — one queue for the whole app. */
const toasts = ref<Toast[]>([]);

let nextId = 0;

function show(
  message: string,
  { type = "success", duration = 2800 }: ToastShowOptions = {},
) {
  const id = ++nextId;
  toasts.value = [...toasts.value, { id, message, type }];

  if (duration > 0) {
    window.setTimeout(() => dismiss(id), duration);
  }

  return id;
}

function dismiss(id: number) {
  toasts.value = toasts.value.filter((toast) => toast.id !== id);
}

function success(message: string, options: ToastMessageOptions = {}) {
  return show(message, { ...options, type: "success" });
}

function error(message: string, options: ToastMessageOptions = {}) {
  return show(message, { ...options, type: "error" });
}

function info(message: string, options: ToastMessageOptions = {}) {
  return show(message, { ...options, type: "info" });
}

/** Favorites-specific feedback (separate icon/color from generic info). */
function favorite(message: string, options: ToastMessageOptions = {}) {
  return show(message, { ...options, type: "favorite" });
}

export function useToast() {
  return {
    toasts,
    show,
    success,
    error,
    info,
    favorite,
    dismiss,
  };
}
