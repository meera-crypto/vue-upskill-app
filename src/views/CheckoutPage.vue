<script setup lang="ts">
/**
 * CheckoutPage — single-page stepped checkout.
 *
 * Flow: Identity → Contact → Address → Shipping → Payment → Review.
 * Progress lives in CheckoutStepper (primary = done/current, grey = ahead).
 *
 * Vue ideas:
 * - useCheckout() holds draft + currentStepId (module-scope shared state)
 * - v-if panels swap one step at a time on the same route
 * - onMounted bootstraps signed-in users past Identity
 * - empty cart redirects back to /cart
 */
import { computed, onMounted, watch } from "vue";
import { useRouter } from "vue-router";
import Breadcrumbs from "@/components/layout/Breadcrumbs.vue";
import CheckoutAddress from "@/components/checkout/CheckoutAddress.vue";
import CheckoutContact from "@/components/checkout/CheckoutContact.vue";
import CheckoutIdentity from "@/components/checkout/CheckoutIdentity.vue";
import CheckoutOrderSummary from "@/components/checkout/CheckoutOrderSummary.vue";
import CheckoutPayment from "@/components/checkout/CheckoutPayment.vue";
import CheckoutReview from "@/components/checkout/CheckoutReview.vue";
import CheckoutShippingMethod from "@/components/checkout/CheckoutShippingMethod.vue";
import CheckoutStepper from "@/components/checkout/CheckoutStepper.vue";
import { useAuth } from "@/composables/useAuth";
import { useCart } from "@/composables/useCart";
import { useCheckout } from "@/composables/useCheckout";
import { useToast } from "@/composables/useToast";
import type { CheckoutIdentityMode, CheckoutStepId } from "@/types/checkout";

const router = useRouter();
const toast = useToast();
const { cartLines, cartCount, cartSubtotal } = useCart();
const { isSignedIn } = useAuth();
const {
  draft,
  currentStepId,
  completedStepIds,
  stepErrors,
  isSubmitting,
  steps,
  shippingMethods,
  freeShippingMin,
  selectedShippingMethod,
  orderTotals,
  updateDraft,
  updateShippingAddress,
  updateBillingAddress,
  goToStep,
  advanceFrom,
  completeIdentity,
  bootstrapCheckout,
  placeOrder,
  resolveBillingAddress,
} = useCheckout();

const breadcrumbItems = computed(() => [
  { label: "Cart", to: { name: "cart" as const } },
  { label: "Checkout" },
]);

const showCreateAccount = computed(
  () => !isSignedIn.value && draft.value.identityMode === "guest",
);

const shippingSummaryLabel = computed(() => {
  const method = selectedShippingMethod.value;
  return method ? `Shipping (${method.label})` : "Shipping";
});

function previousStep(): CheckoutStepId | null {
  const index = steps.findIndex((s) => s.id === currentStepId.value);
  if (index <= 0) return null;
  return steps[index - 1]?.id ?? null;
}

function goBack() {
  const prev = previousStep();
  if (!prev) {
    router.push({ name: "cart" });
    return;
  }
  /* Signed-in users should not return to the identity chooser. */
  if (prev === "identity" && isSignedIn.value) {
    router.push({ name: "cart" });
    return;
  }
  goToStep(prev);
}

function onIdentityContinue(mode: CheckoutIdentityMode) {
  completeIdentity(mode);
}

function onStepContinue(step: CheckoutStepId) {
  const ok = advanceFrom(step);
  if (!ok) {
    toast.error("Please fix the highlighted fields.");
  }
}

async function onPlaceOrder() {
  const result = await placeOrder();
  if (!result.ok) {
    toast.error(result.error);
    return;
  }
  toast.success("Order placed");
  router.push({
    name: "order-confirmation",
    params: { id: result.order.id },
  });
}

onMounted(() => {
  if (cartCount.value < 1) {
    toast.info("Your cart is empty");
    router.replace({ name: "cart" });
    return;
  }
  bootstrapCheckout();
});

watch(cartCount, (count) => {
  if (count < 1 && currentStepId.value !== "review") {
    router.replace({ name: "cart" });
  }
});
</script>

<template>
  <div class="checkout-page">
    <div class="container checkout-page__inner">
      <Breadcrumbs :items="breadcrumbItems" />

      <header class="checkout-page__header">
        <h1 class="checkout-page__title">Checkout</h1>
        <p class="checkout-page__count">
          {{ cartCount }} {{ cartCount === 1 ? "item" : "items" }}
        </p>
      </header>

      <CheckoutStepper
        :steps="steps"
        :current-step-id="currentStepId"
        :completed-step-ids="completedStepIds"
        @select="goToStep"
      />

      <div class="checkout-page__main">
        <div class="checkout-page__panels">
          <CheckoutIdentity
            v-if="currentStepId === 'identity'"
            :errors="stepErrors"
            @continue="onIdentityContinue"
          />

          <CheckoutContact
            v-else-if="currentStepId === 'contact'"
            :draft="draft"
            :errors="stepErrors"
            @update="updateDraft"
            @continue="onStepContinue('contact')"
            @back="goBack"
          />

          <CheckoutAddress
            v-else-if="currentStepId === 'address'"
            :address="draft.shippingAddress"
            :errors="stepErrors"
            @update="updateShippingAddress"
            @continue="onStepContinue('address')"
            @back="goBack"
          />

          <CheckoutShippingMethod
            v-else-if="currentStepId === 'shipping'"
            :methods="shippingMethods"
            :selected-id="draft.shippingMethodId"
            :subtotal="cartSubtotal"
            :free-shipping-min="freeShippingMin"
            :errors="stepErrors"
            @select="(id) => updateDraft({ shippingMethodId: id })"
            @continue="onStepContinue('shipping')"
            @back="goBack"
          />

          <CheckoutPayment
            v-else-if="currentStepId === 'payment'"
            :draft="draft"
            :errors="stepErrors"
            :show-create-account="showCreateAccount"
            @update="updateDraft"
            @update-billing="updateBillingAddress"
            @continue="onStepContinue('payment')"
            @back="goBack"
          />

          <CheckoutReview
            v-else-if="currentStepId === 'review'"
            :draft="draft"
            :billing-address="resolveBillingAddress()"
            :shipping-method="selectedShippingMethod"
            :is-submitting="isSubmitting"
            @place="onPlaceOrder"
            @back="goBack"
          />
        </div>

        <CheckoutOrderSummary
          :lines="cartLines"
          :totals="orderTotals"
          :shipping-label="shippingSummaryLabel"
        >
          <template #edit>
            <RouterLink :to="{ name: 'cart' }" class="btn btn--link">
              Edit cart
            </RouterLink>
          </template>
        </CheckoutOrderSummary>
      </div>
    </div>
  </div>
</template>

<style>
@import "@/assets/styles/components/checkout-page.css";
</style>
