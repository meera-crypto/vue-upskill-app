<script setup lang="ts">
/**
 * CheckoutIdentity — first checkout step for guests.
 *
 * Three paths: continue as guest, sign in, or create account.
 * Vue idea: local form state for auth fields; parent gets `completeIdentity`
 * after a successful choice. Demo auth comes from useAuth().
 */
import { ref, computed } from "vue";
import { useAuth } from "@/composables/useAuth";
import { useToast } from "@/composables/useToast";
import type { CheckoutIdentityMode } from "@/types/checkout";

defineProps<{
  errors: Record<string, string>;
}>();

const emit = defineEmits<{
  continue: [mode: CheckoutIdentityMode];
}>();

const toast = useToast();
const { signIn, signUp, isSignedIn, user } = useAuth();

const mode = ref<CheckoutIdentityMode | null>(null);
const email = ref("");
const password = ref("");
const name = ref("");
const confirmPassword = ref("");
const formError = ref("");
const busy = ref(false);

const showAuthForm = computed(
  () => mode.value === "signin" || mode.value === "signup",
);

function choose(next: CheckoutIdentityMode) {
  mode.value = next;
  formError.value = "";
  if (next === "guest") {
    emit("continue", "guest");
  }
}

async function submitAuth() {
  if (!mode.value || mode.value === "guest") return;
  formError.value = "";
  busy.value = true;
  try {
    if (mode.value === "signin") {
      const result = await signIn(email.value, password.value);
      if (!result.ok) {
        formError.value = result.error;
        return;
      }
      toast.success(`Welcome back, ${result.user.name}`);
      emit("continue", "signin");
      return;
    }

    if (password.value !== confirmPassword.value) {
      formError.value = "Passwords do not match.";
      return;
    }
    const result = await signUp(email.value, password.value, name.value);
    if (!result.ok) {
      formError.value = result.error;
      return;
    }
    toast.success("Account created — continuing checkout");
    emit("continue", "signup");
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <section class="checkout-panel" aria-labelledby="checkout-identity-title">
    <header class="checkout-panel__header">
      <h2 id="checkout-identity-title" class="checkout-panel__title">
        How would you like to check out?
      </h2>
      <p class="checkout-panel__lede">
        Continue as a guest, sign in, or create an account. You can always
        create an account later from your order confirmation.
      </p>
    </header>

    <p v-if="isSignedIn && user" class="checkout-panel__note">
      Signed in as <strong>{{ user.email }}</strong>. Continuing…
    </p>

    <p v-if="errors.identityMode" class="checkout-field__error" role="alert">
      {{ errors.identityMode }}
    </p>

    <div class="checkout-identity__choices" role="group" aria-label="Checkout identity">
      <button
        type="button"
        class="checkout-identity__choice"
        :class="{ 'checkout-identity__choice--active': mode === 'guest' }"
        @click="choose('guest')"
      >
        <span class="checkout-identity__choice-title">Continue as guest</span>
        <span class="checkout-identity__choice-copy">
          Checkout with your email only — no password needed.
        </span>
      </button>

      <button
        type="button"
        class="checkout-identity__choice"
        :class="{ 'checkout-identity__choice--active': mode === 'signin' }"
        @click="choose('signin')"
      >
        <span class="checkout-identity__choice-title">Sign in</span>
        <span class="checkout-identity__choice-copy">
          Use an existing Mercantile demo account.
        </span>
      </button>

      <button
        type="button"
        class="checkout-identity__choice"
        :class="{ 'checkout-identity__choice--active': mode === 'signup' }"
        @click="choose('signup')"
      >
        <span class="checkout-identity__choice-title">Create account</span>
        <span class="checkout-identity__choice-copy">
          Save your details for faster checkout next time.
        </span>
      </button>
    </div>

    <form
      v-if="showAuthForm"
      class="checkout-form checkout-identity__form"
      @submit.prevent="submitAuth"
    >
      <div v-if="mode === 'signup'" class="checkout-field">
        <label class="checkout-field__label" for="checkout-signup-name">
          Name
        </label>
        <input
          id="checkout-signup-name"
          v-model="name"
          class="checkout-field__input"
          type="text"
          autocomplete="name"
          placeholder="Your name"
        />
      </div>

      <div class="checkout-field">
        <label class="checkout-field__label" for="checkout-auth-email">
          Email
          <span class="checkout-field__required" aria-hidden="true">*</span>
        </label>
        <input
          id="checkout-auth-email"
          v-model="email"
          class="checkout-field__input"
          type="email"
          autocomplete="email"
          required
          placeholder="you@example.com"
        />
      </div>

      <div class="checkout-field">
        <label class="checkout-field__label" for="checkout-auth-password">
          Password
          <span class="checkout-field__required" aria-hidden="true">*</span>
        </label>
        <input
          id="checkout-auth-password"
          v-model="password"
          class="checkout-field__input"
          type="password"
          :autocomplete="mode === 'signup' ? 'new-password' : 'current-password'"
          required
          minlength="8"
          placeholder="At least 8 characters"
        />
      </div>

      <div v-if="mode === 'signup'" class="checkout-field">
        <label class="checkout-field__label" for="checkout-auth-confirm">
          Confirm password
          <span class="checkout-field__required" aria-hidden="true">*</span>
        </label>
        <input
          id="checkout-auth-confirm"
          v-model="confirmPassword"
          class="checkout-field__input"
          type="password"
          autocomplete="new-password"
          required
          minlength="8"
        />
      </div>

      <p v-if="formError" class="checkout-field__error" role="alert">
        {{ formError }}
      </p>

      <div class="checkout-panel__actions">
        <button
          type="submit"
          class="btn btn--primary"
          :disabled="busy"
        >
          {{ mode === "signup" ? "Create account & continue" : "Sign in & continue" }}
        </button>
      </div>
    </form>
  </section>
</template>
