<script setup lang="ts">
/**
 * CheckoutStepper — horizontal progress for the checkout steps.
 *
 * Vue idea: presentational component. Parent owns current / completed state
 * and emits `select` when the shopper clicks a reachable step.
 *
 * Visual rule: completed + current use primary; future steps stay grey.
 */
import type { CheckoutStepId, CheckoutStepMeta } from "@/types/checkout";

const props = defineProps<{
  steps: CheckoutStepMeta[];
  currentStepId: CheckoutStepId;
  completedStepIds: CheckoutStepId[];
}>();

const emit = defineEmits<{
  select: [id: CheckoutStepId];
}>();

function isCompleted(id: CheckoutStepId) {
  return props.completedStepIds.includes(id);
}

function isCurrent(id: CheckoutStepId) {
  return props.currentStepId === id;
}

function isReachable(id: CheckoutStepId) {
  if (isCurrent(id) || isCompleted(id)) return true;
  const currentIndex = props.steps.findIndex((s) => s.id === props.currentStepId);
  const targetIndex = props.steps.findIndex((s) => s.id === id);
  return targetIndex >= 0 && targetIndex < currentIndex;
}

function onSelect(id: CheckoutStepId) {
  if (!isReachable(id)) return;
  emit("select", id);
}

function stepState(id: CheckoutStepId) {
  if (isCompleted(id) && !isCurrent(id)) return "completed";
  if (isCurrent(id)) return "current";
  return "upcoming";
}

function connectorDone(index: number) {
  const step = props.steps[index];
  const next = props.steps[index + 1];
  if (!step) return false;
  if (isCompleted(step.id)) return true;
  return next != null && isCurrent(next.id);
}
</script>

<template>
  <nav class="checkout-stepper" aria-label="Checkout progress">
    <ol class="checkout-stepper__list">
      <li
        v-for="(step, index) in steps"
        :key="step.id"
        class="checkout-stepper__item"
        :class="`checkout-stepper__item--${stepState(step.id)}`"
      >
        <button
          type="button"
          class="checkout-stepper__button"
          :aria-current="isCurrent(step.id) ? 'step' : undefined"
          :aria-disabled="!isReachable(step.id) ? 'true' : undefined"
          :disabled="!isReachable(step.id)"
          @click="onSelect(step.id)"
        >
          <span class="checkout-stepper__index" aria-hidden="true">
            <span v-if="isCompleted(step.id) && !isCurrent(step.id)" class="checkout-stepper__check">
              ✓
            </span>
            <span v-else>{{ index + 1 }}</span>
          </span>
          <span class="checkout-stepper__label">
            <span class="checkout-stepper__label-full">{{ step.label }}</span>
            <span class="checkout-stepper__label-short">{{ step.shortLabel }}</span>
          </span>
        </button>
        <span
          v-if="index < steps.length - 1"
          class="checkout-stepper__connector"
          :class="{ 'checkout-stepper__connector--done': connectorDone(index) }"
          aria-hidden="true"
        />
      </li>
    </ol>
  </nav>
</template>
