<script setup lang="ts">
/**
 * CheckoutShippingMethod — pick Standard / Express after address is set.
 *
 * Free standard shipping when subtotal ≥ freeShippingMin (same rule as cart).
 */
import type { ShippingMethod } from "@/types/checkout";

defineProps<{
  methods: ShippingMethod[];
  selectedId: string | null;
  subtotal: number;
  freeShippingMin: number;
  errors: Record<string, string>;
}>();

const emit = defineEmits<{
  select: [id: string];
  continue: [];
  back: [];
}>();

function priceLabel(method: ShippingMethod, subtotal: number, freeMin: number) {
  if (method.id === "standard" && subtotal >= freeMin) return "Free";
  return `$${method.amount.toFixed(2)}`;
}
</script>

<template>
  <section class="checkout-panel" aria-labelledby="checkout-shipping-title">
    <header class="checkout-panel__header">
      <h2 id="checkout-shipping-title" class="checkout-panel__title">
        Shipping method
      </h2>
      <p class="checkout-panel__lede">
        Standard shipping is free on orders ${{ freeShippingMin }}+.
      </p>
    </header>

    <p
      v-if="errors.shippingMethodId"
      class="checkout-field__error"
      role="alert"
    >
      {{ errors.shippingMethodId }}
    </p>

    <div
      class="checkout-shipping__list"
      role="radiogroup"
      aria-label="Shipping methods"
    >
      <label
        v-for="method in methods"
        :key="method.id"
        class="checkout-shipping__option"
        :class="{
          'checkout-shipping__option--selected': selectedId === method.id,
        }"
      >
        <input
          class="checkout-shipping__radio"
          type="radio"
          name="checkout-shipping-method"
          :value="method.id"
          :checked="selectedId === method.id"
          @change="emit('select', method.id)"
        />
        <span class="checkout-shipping__body">
          <span class="checkout-shipping__top">
            <span class="checkout-shipping__name">{{ method.label }}</span>
            <span class="checkout-shipping__price">
              {{ priceLabel(method, subtotal, freeShippingMin) }}
            </span>
          </span>
          <span class="checkout-shipping__meta">
            {{ method.description }} · {{ method.estimatedDays }}
          </span>
        </span>
      </label>
    </div>

    <div class="checkout-panel__actions">
      <button type="button" class="btn btn--tertiary" @click="emit('back')">
        Back
      </button>
      <button type="button" class="btn btn--primary" @click="emit('continue')">
        Continue
      </button>
    </div>
  </section>
</template>
