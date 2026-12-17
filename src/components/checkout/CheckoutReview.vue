<script setup lang="ts">
/**
 * CheckoutReview — final confirm step before placeOrder().
 *
 * Shows a compact read-back of contact, address, shipping, and payment.
 */
import type { CheckoutAddress, CheckoutDraft, ShippingMethod } from "@/types/checkout";

defineProps<{
  draft: CheckoutDraft;
  billingAddress: CheckoutAddress;
  shippingMethod: ShippingMethod | null;
  isSubmitting: boolean;
}>();

const emit = defineEmits<{
  place: [];
  back: [];
}>();

function formatAddress(address: CheckoutAddress) {
  const lines = [
    address.fullName,
    address.line1,
    address.line2,
    [address.city, address.state, address.postalCode].filter(Boolean).join(", "),
    address.country,
  ].filter((line) => String(line || "").trim());
  return lines;
}
</script>

<template>
  <section class="checkout-panel" aria-labelledby="checkout-review-title">
    <header class="checkout-panel__header">
      <h2 id="checkout-review-title" class="checkout-panel__title">
        Review & place order
      </h2>
      <p class="checkout-panel__lede">
        Confirm the details below, then place your demo order.
      </p>
    </header>

    <div class="checkout-review__grid">
      <div class="checkout-review__block">
        <h3 class="checkout-review__heading">Contact</h3>
        <p>{{ draft.email }}</p>
        <p v-if="draft.phone">{{ draft.phone }}</p>
      </div>

      <div class="checkout-review__block">
        <h3 class="checkout-review__heading">Ship to</h3>
        <p v-for="(line, i) in formatAddress(draft.shippingAddress)" :key="`ship-${i}`">
          {{ line }}
        </p>
      </div>

      <div class="checkout-review__block">
        <h3 class="checkout-review__heading">Shipping</h3>
        <p v-if="shippingMethod">
          {{ shippingMethod.label }} — {{ shippingMethod.estimatedDays }}
        </p>
        <p v-else>—</p>
      </div>

      <div class="checkout-review__block">
        <h3 class="checkout-review__heading">Payment</h3>
        <p>
          {{
            draft.paymentMethod === "cod" ? "Cash on delivery" : "Card (demo)"
          }}
        </p>
        <p v-if="!draft.billingSameAsShipping" class="checkout-review__muted">
          Billing differs from shipping
        </p>
      </div>
    </div>

    <div class="checkout-panel__actions">
      <button
        type="button"
        class="btn btn--tertiary"
        :disabled="isSubmitting"
        @click="emit('back')"
      >
        Back
      </button>
      <button
        type="button"
        class="btn btn--primary"
        :disabled="isSubmitting"
        @click="emit('place')"
      >
        {{ isSubmitting ? "Placing order…" : "Place order" }}
      </button>
    </div>
  </section>
</template>
