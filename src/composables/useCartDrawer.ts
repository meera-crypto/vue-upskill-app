/**
 * useCartDrawer — shared open/close state for the cart offcanvas.
 *
 * Vue idea: module-scoped refs (same pattern as useCart / useToast) so any
 * page can open one drawer after add-to-cart without prop-drilling.
 */
import { ref } from "vue";

const isOpen = ref(false);

export function useCartDrawer() {
  function open() {
    isOpen.value = true;
  }

  function close() {
    isOpen.value = false;
  }

  function toggle() {
    isOpen.value = !isOpen.value;
  }

  return {
    isOpen,
    open,
    close,
    toggle,
  };
}
