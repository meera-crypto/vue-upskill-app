<script setup lang="ts">
/**
 * CheckoutOrderSummary — sticky read-only bag totals on the checkout page.
 *
 * Vue idea: props-in only. Cart lines come from the parent so this stays dumb
 * and easy to reuse on the confirmation page later if needed.
 */
import { PRODUCT_IMAGE_FALLBACK } from "@/utils/productModel";
import { formatSelectedOptions } from "@/utils/variants";
import type { CartLineView } from "@/types/cart";
import type { OrderTotals } from "@/types/checkout";

defineProps<{
  lines: CartLineView[];
  totals: OrderTotals;
  shippingLabel?: string;
}>();

function onImageError(event: Event) {
  const img = event.target as HTMLImageElement;
  if (img.src !== PRODUCT_IMAGE_FALLBACK) {
    img.src = PRODUCT_IMAGE_FALLBACK;
  }
}
</script>

<template>
  <aside class="checkout-summary" aria-label="Order summary">
    <h2 class="checkout-summary__title">Order summary</h2>

    <ul class="checkout-summary__lines">
      <li v-for="line in lines" :key="line.key" class="checkout-summary__line">
        <div class="checkout-summary__media">
          <img
            :src="line.product.image || PRODUCT_IMAGE_FALLBACK"
            :alt="line.product.title || 'Product'"
            class="checkout-summary__image"
            loading="lazy"
            @error="onImageError"
          />
        </div>
        <div class="checkout-summary__info">
          <p class="checkout-summary__name">{{ line.product.title }}</p>
          <p
            v-if="formatSelectedOptions(line.product.selectedOptions)"
            class="checkout-summary__opts"
          >
            {{ formatSelectedOptions(line.product.selectedOptions) }}
          </p>
          <p class="checkout-summary__qty">Qty {{ line.quantity }}</p>
        </div>
        <p class="checkout-summary__line-total">
          ${{ (Number(line.product.price) * line.quantity).toFixed(2) }}
        </p>
      </li>
    </ul>

    <div class="checkout-summary__rows">
      <div class="checkout-summary__row">
        <span>Subtotal</span>
        <strong>${{ totals.subtotal.toFixed(2) }}</strong>
      </div>
      <div class="checkout-summary__row">
        <span>{{ shippingLabel || "Shipping" }}</span>
        <strong>
          {{
            totals.shipping === 0 ? "Free" : `$${totals.shipping.toFixed(2)}`
          }}
        </strong>
      </div>
      <div class="checkout-summary__row">
        <span>Tax</span>
        <strong>${{ totals.tax.toFixed(2) }}</strong>
      </div>
      <div class="checkout-summary__row checkout-summary__row--total">
        <span>Total</span>
        <strong>${{ totals.total.toFixed(2) }}</strong>
      </div>
    </div>

    <p class="checkout-summary__edit">
      <slot name="edit" />
    </p>
  </aside>
</template>
