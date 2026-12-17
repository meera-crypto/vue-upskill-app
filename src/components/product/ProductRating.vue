<script setup lang="ts">
/**
 * ProductRating — star badge + score + optional review count.
 *
 * Only render this when the parent already knows a real rating exists
 * (never invent stars). Prefer `getProductRatingProps(product)` from
 * `@/utils/ratingBadge` and `v-bind` the result.
 *
 * `tone` maps to shared `.rating-badge--*` colors.
 * `size="lg"` is used on product details for a slightly larger badge.
 * Default star icon lives here so parents don’t repeat the Lucide slot.
 */
import { computed, useSlots } from "vue";
import { Star } from "@lucide/vue";

const props = withDefaults(
  defineProps<{
    rating: number;
    reviewCount?: number | null;
    tone?: string | null;
    label?: string;
    size?: "md" | "lg";
  }>(),
  {
    reviewCount: null,
    tone: "",
    label: "",
    size: "md",
  },
);

const slots = useSlots();
const hasCustomIcon = computed(() => Boolean(slots.icon));
const iconSize = computed(() => (props.size === "lg" ? 16 : 14));
</script>

<template>
  <p
    class="rating-badge"
    :class="[
      size === 'lg' ? 'rating-badge--lg' : undefined,
      tone ? `rating-badge--${tone}` : undefined,
    ]"
    :aria-label="label"
  >
    <slot v-if="hasCustomIcon" name="icon" />
    <Star
      v-else
      class="rating-badge__icon"
      :size="iconSize"
      fill="currentColor"
      aria-hidden="true"
    />
    <span class="rating-badge__score">
      {{ rating.toFixed(1) }}
    </span>
    <span v-if="reviewCount" class="rating-badge__count">
      ({{ reviewCount }})
    </span>
  </p>
</template>
