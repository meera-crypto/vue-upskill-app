<script setup lang="ts">
/**
 * ProductPurchasePanel — title, price, variants, qty, cart / buy actions.
 *
 * Receives variant selection state from the parent (via useVariantSelection)
 * so Quick View and the details page can share the same composable while
 * keeping different chrome around the buy box.
 */
import { computed, ref, watch } from "vue";
import { hasValidDiscount } from "@/utils/productModel";
import { getProductRatingProps } from "@/utils/ratingBadge";
import { formatSelectedOptions } from "@/utils/variants";
import ProductRating from "@/components/product/ProductRating.vue";
import QuantityStepper from "@/components/QuantityStepper.vue";
import type { Product, ProductOption, ProductVariant } from "@/types/product";

const props = withDefaults(
  defineProps<{
    product: Product;
    displayName: string;
    brandOrCategory?: string;
    selectedOptions: Record<string, string>;
    hasVariants?: boolean;
    optionGroups?: ProductOption[];
    activeVariant?: ProductVariant | null;
    productHasStock?: boolean;
    canPurchase?: boolean;
    showNotifyMe?: boolean;
    inStock?: boolean;
    maxQuantity?: number;
    displayPrice: number;
    selectionHint?: string;
    fewLeft?: boolean;
    canCompare?: boolean;
    optionValueAvailable: (optionName: string, optionValue: string) => boolean;
    optionSwatchHex: (optionName: string, optionValue: string) => string;
  }>(),
  {
    brandOrCategory: "",
    hasVariants: false,
    optionGroups: () => [],
    activeVariant: null,
    productHasStock: false,
    canPurchase: false,
    showNotifyMe: false,
    inStock: false,
    maxQuantity: 1,
    selectionHint: "",
    fewLeft: false,
    canCompare: false,
  },
);

const emit = defineEmits<{
  "select-option": [optionName: string, optionValue: string];
  "add-to-cart": [quantity: number | null];
  "buy-now": [quantity: number | null];
  "notify-me": [];
  "open-compare": [];
}>();

/** Qty before add — shared QuantityStepper (same pill design as cart). */
const quantity = ref(1);

const showDiscount = computed(() => hasValidDiscount(props.product));

const discountPercentLabel = computed(() => {
  if (!showDiscount.value) return "";
  return `${Math.round(Number(props.product.discountPercentage))}% off`;
});

const ratingProps = computed(() => getProductRatingProps(props.product));

const displaySku = computed(() => {
  if (props.activeVariant?.sku) return String(props.activeVariant.sku);
  return props.product?.sku ? String(props.product.sku) : "";
});

const infoRows = computed(() => {
  const rows: { label: string; value: string }[] = [];
  if (displaySku.value) rows.push({ label: "SKU", value: displaySku.value });
  const selectedLabel = formatSelectedOptions(props.selectedOptions);
  if (selectedLabel) {
    rows.push({ label: "Selected", value: selectedLabel });
  }
  if (props.product.availabilityStatus) {
    rows.push({
      label: "Availability",
      value: props.product.availabilityStatus,
    });
  }
  if (props.product.shippingInformation) {
    rows.push({
      label: "Shipping",
      value: props.product.shippingInformation,
    });
  }
  if (props.product.warrantyInformation) {
    rows.push({
      label: "Warranty",
      value: props.product.warrantyInformation,
    });
  }
  if (props.product.returnPolicy) {
    rows.push({ label: "Returns", value: props.product.returnPolicy });
  }
  return rows;
});

watch(
  () => props.product?.id,
  () => {
    quantity.value = 1;
  },
);

watch(
  () => props.maxQuantity,
  (max) => {
    const safeMax = Math.max(1, Math.floor(Number(max) || 1));
    if (quantity.value > safeMax) {
      quantity.value = safeMax;
    }
  },
);

function quantityForCart(): number | null {
  const n = Math.floor(Number(quantity.value));
  if (!Number.isFinite(n) || n < 1) return null;
  return Math.min(props.maxQuantity, n);
}

defineExpose({ quantityForCart });

function onSelectOption(optionName: string, optionValue: string) {
  emit("select-option", optionName, optionValue);
}

function onAddToCart() {
  emit("add-to-cart", quantityForCart());
}

function onBuyOrNotify() {
  if (props.showNotifyMe) {
    emit("notify-me");
    return;
  }
  emit("buy-now", quantityForCart());
}
</script>

<template>
  <section class="product-details__info" aria-labelledby="product-title">
    <p v-if="brandOrCategory" class="product-details__brand">
      {{ brandOrCategory }}
    </p>

    <h1 id="product-title" class="product-details__title">
      {{ displayName }}
    </h1>

    <ProductRating v-if="ratingProps" v-bind="ratingProps" size="lg" />

    <div class="product-details__pricing">
      <p class="product-details__price">${{ displayPrice.toFixed(2) }}</p>
      <p
        v-if="showDiscount && !activeVariant"
        class="product-details__price product-details__price--original"
      >
        ${{ Number(product.originalPrice).toFixed(2) }}
      </p>
      <p
        v-if="discountPercentLabel && !activeVariant"
        class="product-details__offer"
      >
        {{ discountPercentLabel }}
      </p>
    </div>

    <p
      class="product-details__stock"
      :class="{
        'product-details__stock--out': !inStock,
        'product-details__stock--low': fewLeft && canPurchase,
      }"
      aria-live="polite"
    >
      <template v-if="!productHasStock">Out of stock</template>
      <template v-else-if="selectionHint && hasVariants">
        {{ selectionHint }}
      </template>
      <template v-else-if="fewLeft && canPurchase">Only a few left</template>
      <template v-else>In stock</template>
    </p>

    <p v-if="product.description" class="product-details__description">
      {{ product.description }}
    </p>

    <div
      v-if="hasVariants"
      class="product-details__variants"
      aria-label="Product options"
    >
      <div
        v-for="group in optionGroups"
        :key="group.name"
        class="product-details__option-group"
      >
        <p class="product-details__option-label" :id="`option-${group.name}`">
          {{ group.name }}
          <span
            v-if="selectedOptions[group.name]"
            class="product-details__option-value"
          >
            {{ selectedOptions[group.name] }}
          </span>
        </p>
        <div
          class="product-details__option-values"
          role="group"
          :aria-labelledby="`option-${group.name}`"
        >
          <button
            v-for="value in group.values"
            :key="`${group.name}-${value}`"
            type="button"
            class="product-details__option"
            :class="{
              'product-details__option--selected':
                selectedOptions[group.name] === value,
              'product-details__option--swatch': !!optionSwatchHex(
                group.name,
                value,
              ),
              'product-details__option--unavailable': !optionValueAvailable(
                group.name,
                value,
              ),
            }"
            :style="
              optionSwatchHex(group.name, value)
                ? { '--swatch': optionSwatchHex(group.name, value) }
                : undefined
            "
            :aria-pressed="selectedOptions[group.name] === value"
            :aria-label="`${group.name} ${value}`"
            :title="
              optionValueAvailable(group.name, value)
                ? value
                : `${value} unavailable`
            "
            @click="onSelectOption(group.name, value)"
          >
            <span
              v-if="optionSwatchHex(group.name, value)"
              class="product-details__swatch"
              aria-hidden="true"
            />
            <span v-else>{{ value }}</span>
          </button>
        </div>
      </div>
    </div>

    <div class="product-details__buy-box">
      <div class="product-details__purchase-row">
        <div class="product-details__qty">
          <span id="product-qty-label" class="product-details__qty-label">
            Quantity
          </span>
          <QuantityStepper
            input-id="product-qty"
            v-model="quantity"
            :min="1"
            :max="maxQuantity"
            :disabled="!canPurchase"
            aria-labelledby="product-qty-label"
          />
        </div>

        <button
          type="button"
          class="btn btn--primary product-details__cart"
          :disabled="!canPurchase"
          @click="onAddToCart"
        >
          Add to cart
        </button>
      </div>

      <button
        type="button"
        class="btn btn--tertiary product-details__buy"
        :disabled="showNotifyMe ? false : !canPurchase"
        @click="onBuyOrNotify"
      >
        {{ showNotifyMe ? "Notify me" : "Buy now" }}
      </button>
    </div>

    <button
      v-if="canCompare"
      type="button"
      class="btn btn--secondary product-details__compare-btn"
      @click="emit('open-compare')"
    >
      Compare with similar
    </button>

    <dl v-if="infoRows.length" class="product-details__meta-list">
      <div
        v-for="row in infoRows"
        :key="row.label"
        class="product-details__meta-row"
      >
        <dt>{{ row.label }}</dt>
        <dd>{{ row.value }}</dd>
      </div>
    </dl>
  </section>
</template>
