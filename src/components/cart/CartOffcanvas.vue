/**
 * CartOffcanvas — slide-in mini cart from the right.
 *
 * Vue concepts:
 * - Teleport to body so fixed positioning isn’t clipped by page layout
 * - Shared useCartDrawer() open state (any page can open after add-to-cart)
 * - useFocusTrap + Escape + backdrop click for accessible dismiss
 * - useCart() for live lines / qty / subtotal (same bag as the cart page)
 */
<script setup lang="ts">
import { watch, onUnmounted, useTemplateRef } from "vue";
import { useRouter } from "vue-router";
import { X } from "@lucide/vue";
import QuantityStepper from "@/components/QuantityStepper.vue";
import { useCart } from "@/composables/useCart";
import { useCartDrawer } from "@/composables/useCartDrawer";
import { useFocusTrap } from "@/composables/focusTrap";
import { useToast } from "@/composables/useToast";
import { PRODUCT_IMAGE_FALLBACK } from "@/utils/productModel";
import { productDetailsTo } from "@/utils/productRoutes";
import { formatSelectedOptions } from "@/utils/variants";
import type { CartLineView, CartProductSnapshot } from "@/types/cart";

const router = useRouter();
const toast = useToast();
const { isOpen, close } = useCartDrawer();
const {
  cartLines,
  cartCount,
  cartSubtotal,
  setQuantity,
  removeFromCart,
} = useCart();

const panelEl = useTemplateRef<HTMLElement>("panelEl");

useFocusTrap(panelEl, isOpen, { onEscape: close });

watch(isOpen, (open) => {
  document.body.style.overflow = open ? "hidden" : "";
});

onUnmounted(() => {
  document.body.style.overflow = "";
});

function productLabel(product: CartProductSnapshot | null | undefined) {
  return product?.title?.trim() || "Item";
}

function lineOptionsLabel(product: CartProductSnapshot | null | undefined) {
  return formatSelectedOptions(product?.selectedOptions);
}

function lineMax(product: CartProductSnapshot) {
  const stock = Number(product.stock);
  return Number.isFinite(stock) && stock > 0 ? stock : 1;
}

function onRemove(line: CartLineView) {
  removeFromCart(line.key);
  toast.info(`${productLabel(line.product)} removed from cart`);
}

function onImageError(event: Event) {
  const img = event.target as HTMLImageElement;
  if (img.src !== PRODUCT_IMAGE_FALLBACK) {
    img.src = PRODUCT_IMAGE_FALLBACK;
  }
}

function viewFullCart() {
  close();
  router.push({ name: "cart" });
}

function continueShopping() {
  close();
}
</script>

<template>
  <Teleport to="body">
    <Transition name="cart-offcanvas">
      <div v-if="isOpen" class="cart-offcanvas" role="presentation">
        <button
          type="button"
          class="cart-offcanvas__backdrop"
          aria-label="Close cart"
          @click="close"
        />

        <aside
          id="cart-offcanvas"
          ref="panelEl"
          class="cart-offcanvas__panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cart-offcanvas-title"
          tabindex="-1"
        >
          <header class="cart-offcanvas__header">
            <h2 id="cart-offcanvas-title" class="cart-offcanvas__title">
              Your cart
              <template v-if="cartCount > 0">
                ({{ cartCount }} {{ cartCount === 1 ? "item" : "items" }})
              </template>
            </h2>
            <button
              type="button"
              class="cart-offcanvas__close"
              aria-label="Close cart"
              @click="close"
            >
              <X :size="22" aria-hidden="true" />
            </button>
          </header>

          <div class="cart-offcanvas__body">
            <p v-if="cartLines.length === 0" class="cart-offcanvas__empty">
              Your cart is empty.
            </p>

            <ul
              v-else
              class="cart-offcanvas__list"
              aria-label="Cart items"
            >
              <li
                v-for="line in cartLines"
                :key="line.key"
                class="cart-offcanvas__line"
              >
                <div class="cart-offcanvas__media">
                  <img
                    class="cart-offcanvas__image"
                    :src="line.product.image || PRODUCT_IMAGE_FALLBACK"
                    :alt="productLabel(line.product)"
                    width="72"
                    height="72"
                    loading="lazy"
                    @error="onImageError"
                  />
                </div>

                <div class="cart-offcanvas__info">
                  <h3 class="cart-offcanvas__name">
                    <RouterLink
                      class="cart-offcanvas__name-link"
                      :to="
                        productDetailsTo(line.product, {
                          selectedOptions: line.product.selectedOptions,
                        })
                      "
                      @click="close"
                    >
                      {{ productLabel(line.product) }}
                    </RouterLink>
                  </h3>

                  <p
                    v-if="lineOptionsLabel(line.product)"
                    class="cart-offcanvas__variant"
                  >
                    {{ lineOptionsLabel(line.product) }}
                  </p>

                  <div class="cart-offcanvas__meta">
                    <p class="cart-offcanvas__price">
                      ${{
                        (Number(line.product.price) * line.quantity).toFixed(2)
                      }}
                    </p>

                    <QuantityStepper
                      class="cart-offcanvas__qty"
                      :model-value="line.quantity"
                      :min="0"
                      :max="lineMax(line.product)"
                      :aria-label="`Quantity for ${productLabel(line.product)}`"
                      @update:model-value="setQuantity(line.key, $event)"
                    />
                  </div>

                  <button
                    type="button"
                    class="cart-offcanvas__remove"
                    @click="onRemove(line)"
                  >
                    Remove
                  </button>
                </div>
              </li>
            </ul>
          </div>

          <footer class="cart-offcanvas__footer">
            <p v-if="cartLines.length > 0" class="cart-offcanvas__subtotal">
              <span class="cart-offcanvas__subtotal-label">Subtotal</span>
              <span class="cart-offcanvas__subtotal-value">
                ${{ cartSubtotal.toFixed(2) }}
              </span>
            </p>

            <div class="cart-offcanvas__actions">
              <button
                v-if="cartLines.length > 0"
                type="button"
                class="btn btn--primary"
                @click="viewFullCart"
              >
                View cart
              </button>
              <button
                type="button"
                class="btn btn--secondary"
                @click="continueShopping"
              >
                Continue shopping
              </button>
            </div>
          </footer>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>

<style src="@/assets/styles/components/cart-offcanvas.css"></style>
