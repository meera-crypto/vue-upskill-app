<script setup lang="ts">
/**
 * CheckoutContact — email (+ optional phone) for order updates.
 *
 * When signed in, email is read-only from the account. Guest shoppers type it.
 * Vue idea: v-model via computed get/set against the shared draft, or emit
 * updates — here we emit so the parent owns useCheckout().
 */
import { computed } from "vue";
import { useAuth } from "@/composables/useAuth";
import type { CheckoutDraft } from "@/types/checkout";

const props = defineProps<{
  draft: CheckoutDraft;
  errors: Record<string, string>;
  lockedEmail?: boolean;
}>();

const emit = defineEmits<{
  update: [patch: Partial<CheckoutDraft>];
  continue: [];
  back: [];
}>();

const { isSignedIn } = useAuth();

const emailLocked = computed(
  () => props.lockedEmail ?? isSignedIn.value,
);

function onContinue() {
  emit("continue");
}
</script>

<template>
  <section class="checkout-panel" aria-labelledby="checkout-contact-title">
    <header class="checkout-panel__header">
      <h2 id="checkout-contact-title" class="checkout-panel__title">
        Contact
      </h2>
      <p class="checkout-panel__lede">
        We’ll send your order confirmation to this email.
      </p>
    </header>

    <form class="checkout-form" @submit.prevent="onContinue">
      <div class="checkout-field">
        <label class="checkout-field__label" for="checkout-contact-email">
          Email <span class="checkout-field__required" aria-hidden="true">*</span>
        </label>
        <input
          id="checkout-contact-email"
          class="checkout-field__input"
          type="email"
          autocomplete="email"
          required
          :readonly="emailLocked"
          :value="draft.email"
          :aria-invalid="errors.email ? 'true' : undefined"
          :aria-describedby="errors.email ? 'checkout-contact-email-error' : undefined"
          @input="
            emit('update', {
              email: ($event.target as HTMLInputElement).value,
            })
          "
        />
        <p
          v-if="errors.email"
          id="checkout-contact-email-error"
          class="checkout-field__error"
          role="alert"
        >
          {{ errors.email }}
        </p>
        <p v-else-if="emailLocked" class="checkout-field__hint">
          Signed-in email — sign out from Account to use a different address.
        </p>
      </div>

      <div class="checkout-field">
        <label class="checkout-field__label" for="checkout-contact-phone">
          Phone <span class="checkout-field__optional">(optional)</span>
        </label>
        <input
          id="checkout-contact-phone"
          class="checkout-field__input"
          type="tel"
          autocomplete="tel"
          :value="draft.phone"
          :aria-invalid="errors.phone ? 'true' : undefined"
          :aria-describedby="errors.phone ? 'checkout-contact-phone-error' : undefined"
          @input="
            emit('update', {
              phone: ($event.target as HTMLInputElement).value,
            })
          "
        />
        <p
          v-if="errors.phone"
          id="checkout-contact-phone-error"
          class="checkout-field__error"
          role="alert"
        >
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
