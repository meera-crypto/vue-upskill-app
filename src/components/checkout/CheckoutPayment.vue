<script setup lang="ts">
/**
 * CheckoutPayment — billing + payment method (demo card or cash on delivery).
 *
 * Guests can opt in to create an account after the order (password collected here).
 * Card fields are validated but never stored in localStorage (useCheckout strips them).
 */
import type { CheckoutAddress, CheckoutDraft } from "@/types/checkout";

defineProps<{
  draft: CheckoutDraft;
  errors: Record<string, string>;
  showCreateAccount: boolean;
}>();

const emit = defineEmits<{
  update: [patch: Partial<CheckoutDraft>];
  updateBilling: [patch: Partial<CheckoutAddress>];
  continue: [];
  back: [];
}>();

function field(event: Event) {
  return (event.target as HTMLInputElement | HTMLSelectElement).value;
}

function checked(event: Event) {
  return (event.target as HTMLInputElement).checked;
}
</script>

<template>
  <section class="checkout-panel" aria-labelledby="checkout-payment-title">
    <header class="checkout-panel__header">
      <h2 id="checkout-payment-title" class="checkout-panel__title">
        Payment
      </h2>
      <p class="checkout-panel__lede">
        Demo checkout only — no real charges are made.
      </p>
    </header>

    <form class="checkout-form" @submit.prevent="emit('continue')">
      <fieldset class="checkout-fieldset">
        <legend class="checkout-fieldset__legend">Billing address</legend>

        <label class="checkout-check">
          <input
            type="checkbox"
            :checked="draft.billingSameAsShipping"
            @change="
              emit('update', { billingSameAsShipping: checked($event) })
            "
          />
          <span>Same as shipping address</span>
        </label>

        <div v-if="!draft.billingSameAsShipping" class="checkout-form checkout-form--nested">
          <div class="checkout-field">
            <label class="checkout-field__label" for="checkout-bill-name">
              Full name
              <span class="checkout-field__required" aria-hidden="true">*</span>
            </label>
            <input
              id="checkout-bill-name"
              class="checkout-field__input"
              type="text"
              autocomplete="billing name"
              :value="draft.billingAddress.fullName"
              @input="emit('updateBilling', { fullName: field($event) })"
            />
            <p
              v-if="errors['billing.fullName']"
              class="checkout-field__error"
              role="alert"
            >
              {{ errors["billing.fullName"] }}
            </p>
          </div>

          <div class="checkout-field">
            <label class="checkout-field__label" for="checkout-bill-line1">
              Address
              <span class="checkout-field__required" aria-hidden="true">*</span>
            </label>
            <input
              id="checkout-bill-line1"
              class="checkout-field__input"
              type="text"
              autocomplete="billing address-line1"
              :value="draft.billingAddress.line1"
              @input="emit('updateBilling', { line1: field($event) })"
            />
            <p
              v-if="errors['billing.line1']"
              class="checkout-field__error"
              role="alert"
            >
              {{ errors["billing.line1"] }}
            </p>
          </div>

          <div class="checkout-form__row">
            <div class="checkout-field">
              <label class="checkout-field__label" for="checkout-bill-city">
                City
                <span class="checkout-field__required" aria-hidden="true">*</span>
              </label>
              <input
                id="checkout-bill-city"
                class="checkout-field__input"
                type="text"
                autocomplete="billing address-level2"
                :value="draft.billingAddress.city"
                @input="emit('updateBilling', { city: field($event) })"
              />
              <p
                v-if="errors['billing.city']"
                class="checkout-field__error"
                role="alert"
              >
                {{ errors["billing.city"] }}
              </p>
            </div>
            <div class="checkout-field">
              <label class="checkout-field__label" for="checkout-bill-postal">
                Postal code
                <span class="checkout-field__required" aria-hidden="true">*</span>
              </label>
              <input
                id="checkout-bill-postal"
                class="checkout-field__input"
                type="text"
                autocomplete="billing postal-code"
                :value="draft.billingAddress.postalCode"
                @input="emit('updateBilling', { postalCode: field($event) })"
              />
              <p
                v-if="errors['billing.postalCode']"
                class="checkout-field__error"
                role="alert"
              >
                {{ errors["billing.postalCode"] }}
              </p>
            </div>
          </div>

          <div class="checkout-form__row">
            <div class="checkout-field">
              <label class="checkout-field__label" for="checkout-bill-state">
                State / region
                <span class="checkout-field__required" aria-hidden="true">*</span>
              </label>
              <input
                id="checkout-bill-state"
                class="checkout-field__input"
                type="text"
                autocomplete="billing address-level1"
                :value="draft.billingAddress.state"
                @input="emit('updateBilling', { state: field($event) })"
              />
              <p
                v-if="errors['billing.state']"
                class="checkout-field__error"
                role="alert"
              >
                {{ errors["billing.state"] }}
              </p>
            </div>
            <div class="checkout-field">
              <label class="checkout-field__label" for="checkout-bill-country">
                Country
                <span class="checkout-field__required" aria-hidden="true">*</span>
              </label>
              <select
                id="checkout-bill-country"
                class="checkout-field__input"
                autocomplete="billing country"
                :value="draft.billingAddress.country"
                @change="emit('updateBilling', { country: field($event) })"
              >
                <option value="US">United States</option>
                <option value="CA">Canada</option>
                <option value="GB">United Kingdom</option>
                <option value="IN">India</option>
                <option value="AU">Australia</option>
              </select>
            </div>
          </div>
        </div>
      </fieldset>

      <fieldset class="checkout-fieldset">
        <legend class="checkout-fieldset__legend">Payment method</legend>

        <div class="checkout-payment__methods" role="radiogroup">
          <label
            class="checkout-shipping__option"
            :class="{
              'checkout-shipping__option--selected': draft.paymentMethod === 'card',
            }"
          >
            <input
              class="checkout-shipping__radio"
              type="radio"
              name="checkout-payment-method"
              value="card"
              :checked="draft.paymentMethod === 'card'"
              @change="emit('update', { paymentMethod: 'card' })"
            />
            <span class="checkout-shipping__body">
              <span class="checkout-shipping__name">Card</span>
              <span class="checkout-shipping__meta">Demo card — not charged</span>
            </span>
          </label>

          <label
            class="checkout-shipping__option"
            :class="{
              'checkout-shipping__option--selected': draft.paymentMethod === 'cod',
            }"
          >
            <input
              class="checkout-shipping__radio"
              type="radio"
              name="checkout-payment-method"
              value="cod"
              :checked="draft.paymentMethod === 'cod'"
              @change="emit('update', { paymentMethod: 'cod' })"
            />
            <span class="checkout-shipping__body">
              <span class="checkout-shipping__name">Cash on delivery</span>
              <span class="checkout-shipping__meta">Pay when the order arrives</span>
            </span>
          </label>
        </div>

        <div v-if="draft.paymentMethod === 'card'" class="checkout-form checkout-form--nested">
          <div class="checkout-field">
            <label class="checkout-field__label" for="checkout-card-name">
              Name on card
              <span class="checkout-field__required" aria-hidden="true">*</span>
            </label>
            <input
              id="checkout-card-name"
              class="checkout-field__input"
              type="text"
              autocomplete="cc-name"
              :value="draft.cardName"
              @input="emit('update', { cardName: field($event) })"
            />
            <p v-if="errors.cardName" class="checkout-field__error" role="alert">
              {{ errors.cardName }}
            </p>
          </div>

          <div class="checkout-field">
            <label class="checkout-field__label" for="checkout-card-number">
              Card number
              <span class="checkout-field__required" aria-hidden="true">*</span>
            </label>
            <input
              id="checkout-card-number"
              class="checkout-field__input"
              type="text"
              inputmode="numeric"
              autocomplete="cc-number"
              placeholder="4242 4242 4242 4242"
              :value="draft.cardNumber"
              @input="emit('update', { cardNumber: field($event) })"
            />
            <p v-if="errors.cardNumber" class="checkout-field__error" role="alert">
              {{ errors.cardNumber }}
            </p>
          </div>

          <div class="checkout-form__row">
            <div class="checkout-field">
              <label class="checkout-field__label" for="checkout-card-expiry">
                Expiry (MM/YY)
                <span class="checkout-field__required" aria-hidden="true">*</span>
              </label>
              <input
                id="checkout-card-expiry"
                class="checkout-field__input"
                type="text"
                autocomplete="cc-exp"
                placeholder="12/28"
                :value="draft.cardExpiry"
                @input="emit('update', { cardExpiry: field($event) })"
              />
              <p v-if="errors.cardExpiry" class="checkout-field__error" role="alert">
                {{ errors.cardExpiry }}
              </p>
            </div>
            <div class="checkout-field">
              <label class="checkout-field__label" for="checkout-card-cvc">
                CVC
                <span class="checkout-field__required" aria-hidden="true">*</span>
              </label>
              <input
                id="checkout-card-cvc"
                class="checkout-field__input"
                type="text"
                inputmode="numeric"
                autocomplete="cc-csc"
                :value="draft.cardCvc"
                @input="emit('update', { cardCvc: field($event) })"
              />
              <p v-if="errors.cardCvc" class="checkout-field__error" role="alert">
                {{ errors.cardCvc }}
              </p>
            </div>
          </div>
        </div>
      </fieldset>

      <fieldset v-if="showCreateAccount" class="checkout-fieldset">
        <legend class="checkout-fieldset__legend">Save your details</legend>
        <label class="checkout-check">
          <input
            type="checkbox"
            :checked="draft.createAccountAfterOrder"
            @change="
              emit('update', { createAccountAfterOrder: checked($event) })
            "
          />
          <span>Create an account with this email after placing the order</span>
        </label>
        <div v-if="draft.createAccountAfterOrder" class="checkout-field">
          <label class="checkout-field__label" for="checkout-new-password">
            Choose a password
            <span class="checkout-field__required" aria-hidden="true">*</span>
          </label>
          <input
            id="checkout-new-password"
            class="checkout-field__input"
            type="password"
            autocomplete="new-password"
            minlength="8"
            :value="draft.newAccountPassword"
            @input="emit('update', { newAccountPassword: field($event) })"
          />
          <p
            v-if="errors.newAccountPassword"
            class="checkout-field__error"
            role="alert"
          >
            {{ errors.newAccountPassword }}
          </p>
        </div>
      </fieldset>

      <div class="checkout-panel__actions">
        <button type="button" class="btn btn--tertiary" @click="emit('back')">
          Back
        </button>
        <button type="submit" class="btn btn--primary">Review order</button>
      </div>
    </form>
  </section>
</template>
