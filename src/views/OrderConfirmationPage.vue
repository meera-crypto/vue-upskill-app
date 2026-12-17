<script setup lang="ts">
/**
 * OrderConfirmationPage — read-only receipt after a successful checkout.
 *
 * Vue idea: load the order by route param from useOrders (localStorage).
 * If the id is missing, show EmptyState and link home / cart.
 */
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import Breadcrumbs from "@/components/layout/Breadcrumbs.vue";
import EmptyState from "@/components/listing/EmptyState.vue";
import { useOrders } from "@/composables/useOrders";
import { PRODUCT_IMAGE_FALLBACK } from "@/utils/productModel";
import { formatSelectedOptions } from "@/utils/variants";
import type { PlacedOrder } from "@/types/checkout";

const route = useRoute();
const router = useRouter();
const { getOrder } = useOrders();

const order = ref<PlacedOrder | null>(null);

const breadcrumbItems = computed(() => [{ label: "Order confirmation" }]);

const orderId = computed(() => {
  if (route.name !== "order-confirmation") return "";
  return String(route.params.id ?? "");
});

onMounted(() => {
  order.value = getOrder(orderId.value);
});

function continueShopping() {
  router.push({ name: "products" });
}

function onImageError(event: Event) {
  const img = event.target as HTMLImageElement;
  if (img.src !== PRODUCT_IMAGE_FALLBACK) {
    img.src = PRODUCT_IMAGE_FALLBACK;
  }
}

function formatAddress(orderValue: PlacedOrder) {
  const a = orderValue.shippingAddress;
  return [
    a.fullName,
    a.line1,
    a.line2,
    [a.city, a.state, a.postalCode].filter(Boolean).join(", "),
    a.country,
  ].filter((line) => String(line || "").trim());
}
</script>

<template>
  <div class="order-confirmation">
    <div class="container order-confirmation__inner">
      <Breadcrumbs :items="breadcrumbItems" />

      <template v-if="order">
        <header class="order-confirmation__header">
          <h1 class="order-confirmation__title">Thank you for your order</h1>
          <p class="order-confirmation__lede">
            Order <strong>{{ order.id }}</strong> is confirmed. A receipt was
            sent to <strong>{{ order.email }}</strong>
            <template v-if="order.customerType === 'guest'">
              (guest checkout)
            </template>
            .
          </p>
        </header>

        <div class="order-confirmation__grid">
          <section class="order-confirmation__block" aria-label="Items">
            <h2 class="order-confirmation__heading">Items</h2>
            <ul class="order-confirmation__lines">
              <li
                v-for="line in order.lines"
                :key="line.key"
                class="order-confirmation__line"
              >
                <img
                  class="order-confirmation__image"
                  :src="line.product.image || PRODUCT_IMAGE_FALLBACK"
                  :alt="line.product.title || 'Product'"
                  @error="onImageError"
                />
                <div>
                  <p class="order-confirmation__name">{{ line.product.title }}</p>
                  <p
                    v-if="formatSelectedOptions(line.product.selectedOptions)"
                    class="order-confirmation__meta"
                  >
                    {{ formatSelectedOptions(line.product.selectedOptions) }}
                  </p>
                  <p class="order-confirmation__meta">Qty {{ line.quantity }}</p>
                </div>
                <p class="order-confirmation__price">
                  ${{ (Number(line.product.price) * line.quantity).toFixed(2) }}
                </p>
              </li>
            </ul>
          </section>

          <section class="order-confirmation__block" aria-label="Details">
            <h2 class="order-confirmation__heading">Details</h2>
            <p
              v-for="(line, i) in formatAddress(order)"
              :key="`addr-${i}`"
              class="order-confirmation__detail"
            >
              {{ line }}
            </p>
            <p class="order-confirmation__detail">
              {{ order.shippingMethodLabel }} ·
              {{
                order.paymentMethod === "cod"
                  ? "Cash on delivery"
                  : "Card (demo)"
              }}
            </p>
            <div class="order-confirmation__totals">
              <div class="order-confirmation__total-row">
                <span>Subtotal</span>
                <strong>${{ order.totals.subtotal.toFixed(2) }}</strong>
              </div>
              <div class="order-confirmation__total-row">
                <span>Shipping</span>
                <strong>
                  {{
                    order.totals.shipping === 0
                      ? "Free"
                      : `$${order.totals.shipping.toFixed(2)}`
                  }}
                </strong>
              </div>
              <div class="order-confirmation__total-row">
                <span>Tax</span>
                <strong>${{ order.totals.tax.toFixed(2) }}</strong>
              </div>
              <div
                class="order-confirmation__total-row order-confirmation__total-row--grand"
              >
                <span>Total</span>
                <strong>${{ order.totals.total.toFixed(2) }}</strong>
              </div>
            </div>
          </section>
        </div>

        <div class="order-confirmation__actions">
          <button
            type="button"
            class="btn btn--primary"
            @click="continueShopping"
          >
            Continue shopping
          </button>
        </div>
      </template>

      <EmptyState
        v-else
        variant="not-found"
        message="We couldn’t find that order. It may have expired from this browser, or the link is incomplete."
      >
        <template #actions>
          <button
            type="button"
            class="btn btn--primary"
            @click="continueShopping"
          >
            Browse products
          </button>
        </template>
      </EmptyState>
    </div>
  </div>
</template>

<style>
@import "@/assets/styles/components/order-confirmation.css";
</style>
