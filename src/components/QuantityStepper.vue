/**
 * QuantityStepper — shared pill +/- with typed input (PDP design).
 *
 * Vue idea: one presentational component with v-model so cart, offcanvas,
 * and the product details panel all share the same control. A local string
 * draft lets users type freely; we clamp and emit on blur / Enter.
 */
<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Minus, Plus } from "@lucide/vue";

const props = withDefaults(
  defineProps<{
    modelValue: number;
    /** Lowest allowed value (cart uses 0 so minus / typing 0 can remove). */
    min?: number;
    max?: number;
    disabled?: boolean;
    inputId?: string;
    ariaLabel?: string;
    ariaLabelledby?: string;
  }>(),
  {
    min: 1,
    max: Number.POSITIVE_INFINITY,
    disabled: false,
    inputId: "",
    ariaLabel: "",
    ariaLabelledby: "",
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: number];
}>();

/** Draft text while typing — synced from modelValue when not focused. */
const draft = ref(String(props.modelValue));
const focused = ref(false);

watch(
  () => props.modelValue,
  (value) => {
    if (!focused.value) {
      draft.value = String(value);
    }
  },
);

const canDecrease = computed(
  () => !props.disabled && props.modelValue > props.min,
);

const canIncrease = computed(
  () => !props.disabled && props.modelValue < props.max,
);

function clamp(n: number) {
  const max = Number.isFinite(props.max)
    ? props.max
    : Number.POSITIVE_INFINITY;
  return Math.min(max, Math.max(props.min, Math.floor(n)));
}

function commitDraft() {
  const raw = String(draft.value).trim();
  if (!raw) {
    draft.value = String(props.modelValue);
    return;
  }

  const n = Math.floor(Number(raw));
  if (!Number.isFinite(n)) {
    draft.value = String(props.modelValue);
    return;
  }

  const next = clamp(n);
  draft.value = String(next);
  if (next !== props.modelValue) {
    emit("update:modelValue", next);
  }
}

function decrease() {
  if (!canDecrease.value) return;
  emit("update:modelValue", props.modelValue - 1);
}

function increase() {
  if (!canIncrease.value) return;
  emit("update:modelValue", props.modelValue + 1);
}

function onFocus() {
  focused.value = true;
}

function onBlur() {
  focused.value = false;
  commitDraft();
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === "Enter") {
    event.preventDefault();
    (event.target as HTMLInputElement).blur();
  }
}
</script>

<template>
  <div
    class="qty-stepper"
    role="group"
    :aria-label="ariaLabel || undefined"
    :aria-labelledby="ariaLabelledby || undefined"
  >
    <button
      type="button"
      class="qty-stepper__btn"
      aria-label="Decrease quantity"
      :disabled="!canDecrease"
      @click="decrease"
    >
      <Minus :size="20" aria-hidden="true" />
    </button>
    <input
      :id="inputId || undefined"
      v-model="draft"
      class="qty-stepper__input"
      type="number"
      inputmode="numeric"
      :min="min"
      :max="Number.isFinite(max) ? max : undefined"
      step="1"
      :disabled="disabled"
      :aria-label="`Quantity${Number.isFinite(max) ? ` (max ${max})` : ''}`"
      @focus="onFocus"
      @blur="onBlur"
      @keydown="onKeydown"
    />
    <button
      type="button"
      class="qty-stepper__btn"
      aria-label="Increase quantity"
      :disabled="!canIncrease"
      @click="increase"
    >
      <Plus :size="20" aria-hidden="true" />
    </button>
  </div>
</template>

<style src="@/assets/styles/components/quantity-stepper.css"></style>
