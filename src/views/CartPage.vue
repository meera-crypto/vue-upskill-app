<script setup lang="ts">
/**
 * Cart page — active cart lines + Saved for later below.
 *
 * Vue concepts:
 * - useCart() / useSavedForLater() share module-scoped state across the app
 * - Save for later moves a line from the cart bag into the saved bag
 * - Move to cart uses restoreLine (snapshot-aware) then removes from saved
 * - computed shipping / tax / total — derived from cart subtotal only
 */
import { computed } from "vue";
import { useRouter } from "vue-router";
import { Trash2 } from "@lucide/vue";
import Breadcrumbs from "@/components/layout/Breadcrumbs.vue";
import EmptyState from "@/components/listing/EmptyState.vue";
import QuantityStepper from "@/components/QuantityStepper.vue";
import { useCart } from "@/composables/useCart";
import { useSavedForLater } from "@/composables/useSavedForLater";
import { useToast } from "@/composables/useToast";
import { PRODUCT_IMAGE_FALLBACK } from "@/utils/productModel";
import { productDetailsTo } from "@/utils/productRoutes";
import { getProductRatingProps } from "@/utils/ratingBadge";
import { formatSelectedOptions } from "@/utils/variants";
import type { CartLineView, CartProductSnapshot } from "@/types/cart";
import ProductRating from "@/components/product/ProductRating.vue";

/** Demo estimates until real checkout rates exist. */
const SHIPPING_FLAT = 5.99;
const FREE_SHIPPING_MIN = 50;
const TAX_RATE = 0.08;

const router = useRouter();
const toast = useToast();
const {
  cartLines,
  cartCount,
  cartSubtotal,
  setQuantity,
  removeFromCart,
  restoreLine,
  clearCart,
} = useCart();
const { savedLines, savedCount, saveForLater, removeSaved } =
  useSavedForLater();

/** Single crumb for this top-level page (current page has no link). */
const breadcrumbItems = computed(() => [{ label: "Cart" }]);

/** Flat shipping under the free-shipping threshold; otherwise $0. */
const shippingAmount = computed(() =>
  cartSubtotal.value >= FREE_SHIPPING_MIN ? 0 : SHIPPING_FLAT,
);

/** Estimated tax from subtotal (not charged until checkout). */
const taxAmount = computed(() => cartSubtotal.value * TAX_RATE);

const cartTotal = computed(
  () => cartSubtotal.value + shippingAmount.value + taxAmount.value,
);

function productLabel(product: CartProductSnapshot | null | undefined) {
  return product?.title?.trim() || "Item";
}

function lineOptionsLabel(product: CartProductSnapshot | null | undefined) {
  return formatSelectedOptions(product?.selectedOptions);
}

function onRemove(line: CartLineView) {
  removeFromCart(line.key);
  toast.info(`${productLabel(line.product)} removed from cart`);
}

function onSaveForLater(line: CartLineView) {
  saveForLater(line);
  removeFromCart(line.key);
  toast.info(`${productLabel(line.product)} saved for later`);
}

function onMoveToCart(line: CartLineView) {
  if (!restoreLine(line)) {
    toast.error(`Couldn't move ${productLabel(line.product)} to cart`);
    return;
  }
  removeSaved(line.key);
  toast.success(`${productLabel(line.product)} moved to cart`);
}

function onRemoveSaved(line: CartLineView) {
  removeSaved(line.key);
  toast.info(`${productLabel(line.product)} removed from saved`);
}

function onClear() {
  clearCart();
  toast.info("Cart cleared");
}

function onImageError(event: Event) {
  const img = event.target as HTMLImageElement;
  if (img.src !== PRODUCT_IMAGE_FALLBACK) {
    img.src = PRODUCT_IMAGE_FALLBACK;
  }
}

function continueShopping() {
  router.push({ name: "products" });
}

function goToCheckout() {
  if (cartCount.value < 1) {
    toast.info("Your cart is empty");
    return;
  }
  router.push({ name: "checkout" });
}

function lineMax(product: CartProductSnapshot) {
  const stock = Number(product.stock);
  return Number.isFinite(stock) && stock > 0 ? stock : 1;
}
</script>

<template>
  <!-- Header / <main> are in App.vue — shared across routes. -->
  <div class="cart-page">
    <div class="container cart-page__inner">
      <Breadcrumbs :items="breadcrumbItems" />

      <header class="cart-page__header">
        <h1 class="cart-page__title">Your cart</h1>
        <p v-if="cartCount > 0" class="cart-page__count">
          ({{ cartCount }} {{ cartCount === 1 ? "item" : "items" }})
        </p>
      </header>

      <EmptyState
        v-if="cartLines.length === 0"
        class="cart-page__empty"
        message="Your cart is empty."
      >
        <template #actions>
          <button
            type="button"
            class="btn btn--secondary"
            @click="continueShopping"
          >
            Continue shopping
          </button>
        </template>
      </EmptyState>

      <div v-if="cartLines.length > 0" class="cart-page__main">
        <div class="cart-page__list-wrap">
          <!-- Tablet+ column labels; hidden on mobile -->
          <div class="cart-page__col-heads" aria-hidden="true">
            <span class="cart-page__col-head cart-page__col-head--product">
              Product
            </span>
            <span class="cart-page__col-head cart-page__col-head--qty">
              Quantity
            </span>
            <span class="cart-page__col-head cart-page__col-head--price">
              Price
            </span>
          </div>

          <ul class="cart-page__list" aria-label="Cart items">
            <li v-for="line in cartLines" :key="line.key" class="cart-line">
              <div class="cart-line__product">
                <div class="cart-line__media">
                  <img
                    class="cart-line__image"
                    :src="line.product.image || PRODUCT_IMAGE_FALLBACK"
                    :alt="productLabel(line.product)"
                    width="96"
                    height="96"
                    loading="lazy"
                    @error="onImageError"
                  />
                </div>

                <div class="cart-line__info">
                  <div class="cart-line__details">
                    <p
                      v-if="line.product.brand || line.product.categoryLabel"
                      class="cart-line__brand"
                    >
                      {{ line.product.brand || line.product.categoryLabel }}
                    </p>
                    <h2 class="cart-line__title">
                      <RouterLink
                        class="cart-line__title-link"
                        :to="
                          productDetailsTo(line.product, {
                            selectedOptions: line.product.selectedOptions,
                          })
                        "
                      >
                        {{ productLabel(line.product) }}
                      </RouterLink>
                    </h2>

                    <p
                      v-if="lineOptionsLabel(line.product)"
                      class="cart-line__variant"
                    >
                      {{ lineOptionsLabel(line.product) }}
                    </p>
                    <ProductRating
                      v-if="getProductRatingProps(line.product)"
                      class="cart-line__rating"
                      v-bind="getProductRatingProps(line.product)!"
                    />
                  </div>
                </div>
              </div>

              <!-- Center column (shares a row with price on mobile) -->
              <QuantityStepper
                class="cart-line__qty"
                :model-value="line.quantity"
                :min="0"
                :max="lineMax(line.product)"
                :aria-label="`Quantity for ${productLabel(line.product)}`"
                @update:model-value="setQuantity(line.key, $event)"
              />

              <!-- Right column: price + actions (stacked on desktop) -->
              <div class="cart-line__price-col">
                <p class="cart-line__line-total">
                  ${{ (Number(line.product.price) * line.quantity).toFixed(2) }}
                </p>
                <div class="cart-line__actions">
                  <button
                    type="button"
                    class="btn btn--link"
                    @click="onSaveForLater(line)"
                  >
                    Save for later
                  </button>
                  <button
                    type="button"
                    class="cart-line__remove"
                    :aria-label="`Remove ${productLabel(line.product)}`"
                    @click="onRemove(line)"
                  >
                    <Trash2 :size="20" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            </li>
          </ul>
        </div>

        <aside class="cart-page__summary" aria-label="Order summary">
          <h4 class="h4">Order Summary</h4>
          <div class="cart-page__summary-row">
            <span>Subtotal</span>
            <strong>${{ cartSubtotal.toFixed(2) }}</strong>
          </div>
          <div class="cart-page__summary-row">
            <span>Shipping</span>
            <strong>
              {{
                shippingAmount === 0 ? "Free" : `$${shippingAmount.toFixed(2)}`
              }}
            </strong>
          </div>
          <div class="cart-page__summary-row">
            <span>Tax</span>
            <strong>${{ taxAmount.toFixed(2) }}</strong>
          </div>
          <div class="cart-page__summary-row cart-page__summary-row--coupon">
            <input
              type="text"
              class="cart-page__summary-coupon"
              placeholder="Enter coupon code"
            />
            <button type="button" class="btn btn--link">Apply</button>
          </div>
          <div class="cart-page__summary-row cart-page__summary-row--total">
            <span>Total</span>
            <strong>${{ cartTotal.toFixed(2) }}</strong>
          </div>
          <p class="cart-page__summary-note">
            Shipping is free on orders ${{ FREE_SHIPPING_MIN }}+. Tax is an
            estimate and finalized at checkout.
          </p>
          <button
            type="button"
            class="btn btn--primary cart-page__checkout"
            @click="goToCheckout"
          >
            Checkout
          </button>
          <div class="cart-page__summary-actions">
            <button
              type="button"
              class="btn btn--secondary"
              @click="continueShopping"
            >
              Continue shopping
            </button>
            <button type="button" class="btn btn--tertiary" @click="onClear">
              Clear cart
            </button>
          </div>
        </aside>
      </div>

      <section
        v-if="savedLines.length > 0"
        class="cart-page__saved"
        aria-label="Saved for later"
      >
        <header class="cart-page__saved-header">
          <h2 class="cart-page__saved-title">Saved for later</h2>
          <p class="cart-page__saved-count">
            ({{ savedCount }} {{ savedCount === 1 ? "item" : "items" }})
          </p>
        </header>

        <ul class="cart-page__list" aria-label="Saved for later items">
          <li
            v-for="line in savedLines"
            :key="line.key"
            class="cart-line cart-line--saved"
          >
            <div class="cart-line__product">
              <div class="cart-line__media">
                <img
                  class="cart-line__image"
                  :src="line.product.image || PRODUCT_IMAGE_FALLBACK"
                  :alt="productLabel(line.product)"
                  width="104"
                  height="136"
                  loading="lazy"
                  @error="onImageError"
                />
              </div>

              <div class="cart-line__info">
                <div class="cart-line__details">
                  <p
                    v-if="line.product.brand || line.product.categoryLabel"
                    class="cart-line__brand"
                  >
                    {{ line.product.brand || line.product.categoryLabel }}
                  </p>
                  <h2 class="cart-line__title">
                    <RouterLink
                      class="cart-line__title-link"
                      :to="
                        productDetailsTo(line.product, {
                          selectedOptions: line.product.selectedOptions,
                        })
                      "
                    >
                      {{ productLabel(line.product) }}
                    </RouterLink>
                  </h2>

                  <p
                    v-if="lineOptionsLabel(line.product)"
                    class="cart-line__variant"
                  >
                    {{ lineOptionsLabel(line.product) }}
                  </p>
                  <p class="cart-line__variant">Qty {{ line.quantity }}</p>
                  <ProductRating
                    v-if="getProductRatingProps(line.product)"
                    class="cart-line__rating"
                    v-bind="getProductRatingProps(line.product)!"
                  />
                </div>
              </div>
            </div>

            <div class="cart-line__price-col">
              <p class="cart-line__line-total">
                ${{ Number(line.product.price).toFixed(2) }}
              </p>
              <div class="cart-line__actions">
                <button
                  type="button"
                  class="btn btn--link"
                  @click="onMoveToCart(line)"
                >
                  Move to cart
                </button>
                <button
                  type="button"
                  class="cart-line__remove"
                  :aria-label="`Remove ${productLabel(line.product)} from saved`"
                  @click="onRemoveSaved(line)"
                >
                  <Trash2 :size="20" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<style>
@import "@/assets/styles/components/cart-page.css";
</style>
