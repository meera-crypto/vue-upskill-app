<script setup lang="ts">
/**
 * CheckoutAddress — shipping address fields for the address step.
 *
 * Vue idea: emit partial address patches; parent merges into useCheckout draft.
 */
import type { CheckoutAddress } from "@/types/checkout";

defineProps<{
  address: CheckoutAddress;
  errors: Record<string, string>;
}>();

const emit = defineEmits<{
  update: [patch: Partial<CheckoutAddress>];
  continue: [];
  back: [];
}>();

function field(event: Event) {
  return (event.target as HTMLInputElement | HTMLSelectElement).value;
}
</script>

<template>
  <section class="checkout-panel" aria-labelledby="checkout-address-title">
    <header class="checkout-panel__header">
      <h2 id="checkout-address-title" class="checkout-panel__title">
        Shipping address
      </h2>
      <p class="checkout-panel__lede">
        Where should we send your order?
      </p>
    </header>

    <form class="checkout-form" @submit.prevent="emit('continue')">
      <div class="checkout-field">
        <label class="checkout-field__label" for="checkout-ship-name">
          Full name
          <span class="checkout-field__required" aria-hidden="true">*</span>
        </label>
        <input
          id="checkout-ship-name"
          class="checkout-field__input"
          type="text"
          autocomplete="shipping name"
          required
          :value="address.fullName"
          :aria-invalid="errors.fullName ? 'true' : undefined"
          @input="emit('update', { fullName: field($event) })"
        />
        <p v-if="errors.fullName" class="checkout-field__error" role="alert">
          {{ errors.fullName }}
        </p>
      </div>

      <div class="checkout-field">
        <label class="checkout-field__label" for="checkout-ship-line1">
          Address
          <span class="checkout-field__required" aria-hidden="true">*</span>
        </label>
        <input
          id="checkout-ship-line1"
          class="checkout-field__input"
          type="text"
          autocomplete="shipping address-line1"
          required
          :value="address.line1"
          :aria-invalid="errors.line1 ? 'true' : undefined"
          @input="emit('update', { line1: field($event) })"
        />
        <p v-if="errors.line1" class="checkout-field__error" role="alert">
          {{ errors.line1 }}
        </p>
      </div>

      <div class="checkout-field">
        <label class="checkout-field__label" for="checkout-ship-line2">
          Apartment, suite, etc.
          <span class="checkout-field__optional">(optional)</span>
        </label>
        <input
          id="checkout-ship-line2"
          class="checkout-field__input"
          type="text"
          autocomplete="shipping address-line2"
          :value="address.line2"
          @input="emit('update', { line2: field($event) })"
        />
      </div>

      <div class="checkout-form__row">
        <div class="checkout-field">
          <label class="checkout-field__label" for="checkout-ship-city">
            City
            <span class="checkout-field__required" aria-hidden="true">*</span>
          </label>
          <input
            id="checkout-ship-city"
            class="checkout-field__input"
            type="text"
            autocomplete="shipping address-level2"
            required
            :value="address.city"
            :aria-invalid="errors.city ? 'true' : undefined"
            @input="emit('update', { city: field($event) })"
          />
          <p v-if="errors.city" class="checkout-field__error" role="alert">
            {{ errors.city }}
          </p>
        </div>

        <div class="checkout-field">
          <label class="checkout-field__label" for="checkout-ship-state">
            State / region
            <span class="checkout-field__required" aria-hidden="true">*</span>
          </label>
          <input
            id="checkout-ship-state"
            class="checkout-field__input"
            type="text"
            autocomplete="shipping address-level1"
            required
            :value="address.state"
            :aria-invalid="errors.state ? 'true' : undefined"
            @input="emit('update', { state: field($event) })"
          />
          <p v-if="errors.state" class="checkout-field__error" role="alert">
            {{ errors.state }}
          </p>
        </div>
      </div>

      <div class="checkout-form__row">
        <div class="checkout-field">
          <label class="checkout-field__label" for="checkout-ship-postal">
            Postal code
            <span class="checkout-field__required" aria-hidden="true">*</span>
          </label>
          <input
            id="checkout-ship-postal"
            class="checkout-field__input"
            type="text"
            autocomplete="shipping postal-code"
            required
            :value="address.postalCode"
            :aria-invalid="errors.postalCode ? 'true' : undefined"
            @input="emit('update', { postalCode: field($event) })"
          />
          <p v-if="errors.postalCode" class="checkout-field__error" role="alert">
            {{ errors.postalCode }}
          </p>
        </div>

        <div class="checkout-field">
          <label class="checkout-field__label" for="checkout-ship-country">
            Country
            <span class="checkout-field__required" aria-hidden="true">*</span>
          </label>
          <select
            id="checkout-ship-country"
            class="checkout-field__input"
            autocomplete="shipping country"
            required
            :value="address.country"
            :aria-invalid="errors.country ? 'true' : undefined"
            @change="emit('update', { country: field($event) })"
          >
            <option value="US">United States</option>
            <option value="CA">Canada</option>
            <option value="GB">United Kingdom</option>
            <option value="IN">India</option>
            <option value="AU">Australia</option>
          </select>
          <p v-if="errors.country" class="checkout-field__error" role="alert">
            {{ errors.country }}
          </p>
        </div>
      </div>

      <div class="checkout-field">
        <label class="checkout-field__label" for="checkout-ship-phone">
          Phone <span class="checkout-field__optional">(optional)</span>
        </label>
        <input
          id="checkout-ship-phone"
          class="checkout-field__input"
          type="tel"
          autocomplete="shipping tel"
          :value="address.phone"
          :aria-invalid="errors.phone ? 'true' : undefined"
          @input="emit('update', { phone: field($event) })"
        />
        <p v-if="errors.phone" class="checkout-field__error" role="alert">
          {{ errors.phone }}
        </p>
      </div>

      <div class="checkout-panel__actions">
        <button type="button" class="btn btn--tertiary" @click="emit('back')">
          Back
        </button>
        <button type="submit" class="btn btn--primary">Continue</button>
      </div>
    </form>
  </section>
</template>
