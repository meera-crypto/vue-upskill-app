<script setup lang="ts">
/**
 * SortDropdown — labeled <select> for the product listing toolbar.
 *
 * Vue ideas:
 * - `defineModel` — two-way bind the selected sort value to the parent
 *   (parent writes `v-model="filters.sort"`; this component emits updates)
 * - Props for the option list so the composable owns the allowed values
 * - `defineModel<SortValue>()` types the v-model binding
 */
import type { SortOption, SortValue } from "@/types/listing";

defineProps<{
  options: SortOption[];
}>();

const model = defineModel<SortValue>({ required: true });
</script>

<template>
  <div class="sort-dropdown">
    <label class="sort-dropdown__label" for="product-sort">Sort by</label>
    <select
      id="product-sort"
      class="sort-dropdown__select"
      aria-label="Sort by"
      v-model="model"
    >
      <option
        v-for="option in options"
        :key="option.value"
        :value="option.value"
      >
        {{ option.label }}
      </option>
    </select>
  </div>
</template>
