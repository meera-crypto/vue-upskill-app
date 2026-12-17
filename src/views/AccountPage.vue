<script setup lang="ts">
/**
 * Account page — demo auth status + shortcuts.
 *
 * Vue ideas: useAuth() shares the same session as checkout sign-in / sign-up.
 * Guests see create/sign-in prompts; signed-in users can sign out.
 */
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import Breadcrumbs from "@/components/layout/Breadcrumbs.vue";
import EmptyState from "@/components/listing/EmptyState.vue";
import { useAuth } from "@/composables/useAuth";
import { useToast } from "@/composables/useToast";

const router = useRouter();
const toast = useToast();
const { user, isSignedIn, signIn, signUp, signOut } = useAuth();

const breadcrumbItems = computed(() => [{ label: "Account" }]);

const mode = ref<"signin" | "signup">("signin");
const email = ref("");
const password = ref("");
const name = ref("");
const confirmPassword = ref("");
const formError = ref("");
const busy = ref(false);

function goToFavorites() {
  router.push({ name: "favorites" });
}

function goToCart() {
  router.push({ name: "cart" });
}

function continueShopping() {
  router.push({ name: "products" });
}

function onSignOut() {
  signOut();
  toast.info("Signed out");
}

async function submitAuth() {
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
    toast.success("Account created");
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="account-page">
    <div class="container account-page__inner">
      <Breadcrumbs :items="breadcrumbItems" />

      <header class="account-page__header">
        <h1 class="account-page__title">Your account</h1>
      </header>

      <template v-if="isSignedIn && user">
        <section class="account-page__card" aria-label="Signed in">
          <p class="account-page__welcome">
            Signed in as <strong>{{ user.email }}</strong>
          </p>
          <p v-if="user.name" class="account-page__meta">{{ user.name }}</p>
          <div class="account-page__actions">
            <button
              type="button"
              class="btn btn--secondary"
              @click="goToFavorites"
            >
              Favorites
            </button>
            <button type="button" class="btn btn--secondary" @click="goToCart">
              Cart
            </button>
            <button
              type="button"
              class="btn btn--tertiary"
              @click="onSignOut"
            >
              Sign out
            </button>
          </div>
        </section>
      </template>

      <template v-else>
        <EmptyState
          message="You’re browsing as a guest. Sign in or create a demo account to speed up checkout. Auth is simulated in this browser only."
        />

        <section class="account-page__card" aria-label="Sign in or create account">
          <div class="account-page__tabs" role="tablist" aria-label="Account mode">
            <button
              type="button"
              class="account-page__tab"
              :class="{ 'account-page__tab--active': mode === 'signin' }"
              role="tab"
              :aria-selected="mode === 'signin'"
              @click="mode = 'signin'"
            >
              Sign in
            </button>
            <button
              type="button"
              class="account-page__tab"
              :class="{ 'account-page__tab--active': mode === 'signup' }"
              role="tab"
              :aria-selected="mode === 'signup'"
              @click="mode = 'signup'"
            >
              Create account
            </button>
          </div>

          <form class="checkout-form" @submit.prevent="submitAuth">
            <div v-if="mode === 'signup'" class="checkout-field">
              <label class="checkout-field__label" for="account-name">Name</label>
              <input
                id="account-name"
                v-model="name"
                class="checkout-field__input"
                type="text"
                autocomplete="name"
              />
            </div>

            <div class="checkout-field">
              <label class="checkout-field__label" for="account-email">
                Email
                <span class="checkout-field__required" aria-hidden="true">*</span>
              </label>
              <input
                id="account-email"
                v-model="email"
                class="checkout-field__input"
                type="email"
                autocomplete="email"
                required
              />
            </div>

            <div class="checkout-field">
              <label class="checkout-field__label" for="account-password">
                Password
                <span class="checkout-field__required" aria-hidden="true">*</span>
              </label>
              <input
                id="account-password"
                v-model="password"
                class="checkout-field__input"
                type="password"
                :autocomplete="mode === 'signup' ? 'new-password' : 'current-password'"
                required
                minlength="8"
              />
            </div>

            <div v-if="mode === 'signup'" class="checkout-field">
              <label class="checkout-field__label" for="account-confirm">
                Confirm password
                <span class="checkout-field__required" aria-hidden="true">*</span>
              </label>
              <input
                id="account-confirm"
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

            <div class="account-page__actions">
              <button
                type="submit"
                class="btn btn--primary"
                :disabled="busy"
              >
                {{ mode === "signup" ? "Create account" : "Sign in" }}
              </button>
              <button
                type="button"
                class="btn btn--secondary"
                @click="continueShopping"
              >
                Browse products
              </button>
            </div>
          </form>
        </section>
      </template>
    </div>
  </div>
</template>

<style>
@import "@/assets/styles/components/account-page.css";
@import "@/assets/styles/components/checkout-page.css";
</style>
