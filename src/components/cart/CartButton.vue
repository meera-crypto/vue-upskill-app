<script setup lang="ts">
/**
 * CartButton — header/nav control that opens the cart offcanvas.
 *
 * Vue idea: this component calls useCart() / useCartDrawer() itself so
 * parents do not need to pass count or open handlers. Same shared module
 * state as the rest of the app.
 */
import { ShoppingCart } from "@lucide/vue";
import { useCart } from "@/composables/useCart";
import { useCartDrawer } from "@/composables/useCartDrawer";

const { cartCount } = useCart();
const { isOpen, open } = useCartDrawer();
</script>

<template>
  <button
    type="button"
    class="nav-icon"
    aria-label="Cart"
    :aria-expanded="isOpen"
    aria-controls="cart-offcanvas"
    @click="open"
  >
    <ShoppingCart :size="24" />
    <span class="nav-label">Cart</span>
    <span v-if="cartCount > 0" class="nav-badge" aria-hidden="true">
      {{ cartCount }}
    </span>
  </button>
</template>
