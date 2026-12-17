/**
 * useCheckout — draft state + step navigation for the single-page checkout.
 *
 * Vue ideas:
 * - Module-scope refs keep the draft while moving between steps
 * - currentStepId drives which panel CheckoutPage shows
 * - completedStepIds powers the stepper (primary = done, grey = ahead)
 * - Validation helpers return field → message maps for inline errors
 */
import { ref, computed } from "vue";
import { useAuth } from "@/composables/useAuth";
import { useCart } from "@/composables/useCart";
import { useOrders } from "@/composables/useOrders";
import type { CartLineView } from "@/types/cart";
import {
  CHECKOUT_STEPS,
  FREE_SHIPPING_MIN,
  SHIPPING_METHODS,
  TAX_RATE,
  emptyCheckoutDraft,
  type CheckoutAddress,
  type CheckoutDraft,
  type CheckoutIdentityMode,
  type CheckoutStepId,
  type OrderTotals,
  type PlacedOrder,
} from "@/types/checkout";
import {
  validateCardCvc,
  validateCardExpiry,
  validateCardNumber,
  validateEmail,
  validatePassword,
  validatePhone,
  validatePostalCode,
  validateRequired,
} from "@/utils/checkoutValidation";

const DRAFT_KEY = "mercantile-checkout-draft";
const ORDER_ID_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** Demo order id like ORD-7K4P9X2M (random uppercase base36). */
function createOrderId(length = 8): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let body = "";
  for (const byte of bytes) {
    body += ORDER_ID_ALPHABET[byte % ORDER_ID_ALPHABET.length];
  }
  return `ORD-${body}`;
}

function loadDraft(): CheckoutDraft {
  if (typeof window === "undefined") return emptyCheckoutDraft();
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return emptyCheckoutDraft();
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return emptyCheckoutDraft();
    }
    return { ...emptyCheckoutDraft(), ...(parsed as CheckoutDraft) };
  } catch {
    return emptyCheckoutDraft();
  }
}

function persistDraft(draft: CheckoutDraft) {
  if (typeof window === "undefined") return;
  try {
    /* Never keep guest password or full card PAN in session. */
    const safe: CheckoutDraft = {
      ...draft,
      newAccountPassword: "",
      cardNumber: "",
      cardCvc: "",
    };
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(safe));
  } catch {
    /* ignore */
  }
}

const draft = ref<CheckoutDraft>(loadDraft());
const currentStepId = ref<CheckoutStepId>("identity");
const completedStepIds = ref<CheckoutStepId[]>([]);
const stepErrors = ref<Record<string, string>>({});
const isSubmitting = ref(false);

const { user, isSignedIn, signUp } = useAuth();
const { cartLines, cartSubtotal, clearCart } = useCart();
const { saveOrder } = useOrders();

function markCompleted(step: CheckoutStepId) {
  if (!completedStepIds.value.includes(step)) {
    completedStepIds.value = [...completedStepIds.value, step];
  }
}

function uncompleteFrom(step: CheckoutStepId) {
  const index = CHECKOUT_STEPS.findIndex((s) => s.id === step);
  if (index < 0) return;
  const keep = new Set(
    CHECKOUT_STEPS.slice(0, index).map((s) => s.id),
  );
  completedStepIds.value = completedStepIds.value.filter((id) => keep.has(id));
}

function updateDraft(patch: Partial<CheckoutDraft>) {
  draft.value = { ...draft.value, ...patch };
  persistDraft(draft.value);
}

function updateShippingAddress(patch: Partial<CheckoutAddress>) {
  updateDraft({
    shippingAddress: { ...draft.value.shippingAddress, ...patch },
  });
}

function updateBillingAddress(patch: Partial<CheckoutAddress>) {
  updateDraft({
    billingAddress: { ...draft.value.billingAddress, ...patch },
  });
}

const selectedShippingMethod = computed(() =>
  SHIPPING_METHODS.find((m) => m.id === draft.value.shippingMethodId) ?? null,
);

const shippingAmount = computed(() => {
  const method = selectedShippingMethod.value;
  if (!method) {
    return cartSubtotal.value >= FREE_SHIPPING_MIN ? 0 : 5.99;
  }
  if (method.id === "standard" && cartSubtotal.value >= FREE_SHIPPING_MIN) {
    return 0;
  }
  return method.amount;
});

const taxAmount = computed(() => cartSubtotal.value * TAX_RATE);

const orderTotals = computed((): OrderTotals => {
  const subtotal = cartSubtotal.value;
  const shipping = shippingAmount.value;
  const tax = taxAmount.value;
  return {
    subtotal,
    shipping,
    tax,
    total: subtotal + shipping + tax,
  };
});

const currentStepIndex = computed(() =>
  CHECKOUT_STEPS.findIndex((s) => s.id === currentStepId.value),
);

function isStepCompleted(id: CheckoutStepId) {
  return completedStepIds.value.includes(id);
}

function canVisitStep(id: CheckoutStepId) {
  if (id === currentStepId.value) return true;
  if (isStepCompleted(id)) return true;
  const target = CHECKOUT_STEPS.findIndex((s) => s.id === id);
  return target >= 0 && target <= currentStepIndex.value;
}

function goToStep(id: CheckoutStepId) {
  if (!canVisitStep(id)) return false;
  const targetIndex = CHECKOUT_STEPS.findIndex((s) => s.id === id);
  const currentIndex = CHECKOUT_STEPS.findIndex(
    (s) => s.id === currentStepId.value,
  );
  /* Moving backward drops “completed” on later steps so the stepper stays honest. */
  if (targetIndex >= 0 && targetIndex < currentIndex) {
    const nextId = CHECKOUT_STEPS[targetIndex + 1]?.id;
    if (nextId) uncompleteFrom(nextId);
  }
  currentStepId.value = id;
  stepErrors.value = {};
  return true;
}

function resolveBillingAddress(): CheckoutAddress {
  if (draft.value.billingSameAsShipping) {
    return { ...draft.value.shippingAddress };
  }
  return { ...draft.value.billingAddress };
}

function validateAddress(
  address: CheckoutAddress,
  prefix = "",
): Record<string, string> {
  const errors: Record<string, string> = {};
  const key = (field: string) => (prefix ? `${prefix}.${field}` : field);

  const fullName = validateRequired(address.fullName, "Full name");
  if (fullName) errors[key("fullName")] = fullName;

  const line1 = validateRequired(address.line1, "Address");
  if (line1) errors[key("line1")] = line1;

  const city = validateRequired(address.city, "City");
  if (city) errors[key("city")] = city;

  const state = validateRequired(address.state, "State / region");
  if (state) errors[key("state")] = state;

  const postal = validatePostalCode(address.postalCode);
  if (postal) errors[key("postalCode")] = postal;

  const country = validateRequired(address.country, "Country");
  if (country) errors[key("country")] = country;

  const phone = validatePhone(address.phone, false);
  if (phone) errors[key("phone")] = phone;

  return errors;
}

function validateIdentityChoice(): Record<string, string> {
  if (isSignedIn.value) return {};
  if (!draft.value.identityMode) {
    return { identityMode: "Choose how you want to check out." };
  }
  return {};
}

function validateContact(): Record<string, string> {
  const errors: Record<string, string> = {};
  const email = validateEmail(draft.value.email);
  if (email) errors.email = email;
  const phone = validatePhone(draft.value.phone, false);
  if (phone) errors.phone = phone;
  return errors;
}

function validateShippingMethod(): Record<string, string> {
  if (!draft.value.shippingMethodId) {
    return { shippingMethodId: "Select a shipping method." };
  }
  return {};
}

function validatePayment(): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!draft.value.billingSameAsShipping) {
    Object.assign(errors, validateAddress(draft.value.billingAddress, "billing"));
  }

  if (draft.value.paymentMethod === "card") {
    const name = validateRequired(draft.value.cardName, "Name on card");
    if (name) errors.cardName = name;
    const number = validateCardNumber(draft.value.cardNumber);
    if (number) errors.cardNumber = number;
    const expiry = validateCardExpiry(draft.value.cardExpiry);
    if (expiry) errors.cardExpiry = expiry;
    const cvc = validateCardCvc(draft.value.cardCvc);
    if (cvc) errors.cardCvc = cvc;
  }

  if (draft.value.createAccountAfterOrder && !isSignedIn.value) {
    const password = validatePassword(draft.value.newAccountPassword);
    if (password) errors.newAccountPassword = password;
  }

  return errors;
}

function validateStep(step: CheckoutStepId): Record<string, string> {
  switch (step) {
    case "identity":
      return validateIdentityChoice();
    case "contact":
      return validateContact();
    case "address":
      return validateAddress(draft.value.shippingAddress);
    case "shipping":
      return validateShippingMethod();
    case "payment":
      return validatePayment();
    case "review":
      return {};
    default:
      return {};
  }
}

function advanceFrom(step: CheckoutStepId): boolean {
  const errors = validateStep(step);
  stepErrors.value = errors;
  if (Object.keys(errors).length > 0) return false;

  markCompleted(step);
  const index = CHECKOUT_STEPS.findIndex((s) => s.id === step);
  const next = CHECKOUT_STEPS[index + 1];
  if (next) {
    currentStepId.value = next.id;
  }
  persistDraft(draft.value);
  return true;
}

/**
 * After identity is resolved (guest chosen, or signed in / signed up),
 * jump to contact with email prefilled when possible.
 */
function completeIdentity(mode: CheckoutIdentityMode) {
  updateDraft({ identityMode: mode });
  if (isSignedIn.value && user.value) {
    updateDraft({
      email: user.value.email,
      shippingAddress: {
        ...draft.value.shippingAddress,
        fullName:
          draft.value.shippingAddress.fullName || user.value.name || "",
      },
    });
  }
  stepErrors.value = {};
  markCompleted("identity");
  currentStepId.value = "contact";
  persistDraft(draft.value);
}

/** Signed-in shoppers skip the identity chooser on entry. */
function bootstrapCheckout() {
  stepErrors.value = {};
  if (isSignedIn.value && user.value) {
    updateDraft({
      identityMode: "signin",
      email: draft.value.email || user.value.email,
    });
    if (!isStepCompleted("identity")) {
      markCompleted("identity");
    }
    if (currentStepId.value === "identity") {
      currentStepId.value = "contact";
    }
  } else if (!draft.value.identityMode) {
    currentStepId.value = "identity";
    completedStepIds.value = [];
  }
}

function resetCheckout() {
  draft.value = emptyCheckoutDraft();
  currentStepId.value = "identity";
  completedStepIds.value = [];
  stepErrors.value = {};
  isSubmitting.value = false;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      /* ignore */
    }
  }
}

async function placeOrder(): Promise<
  { ok: true; order: PlacedOrder } | { ok: false; error: string }
> {
  if (cartLines.value.length === 0) {
    return { ok: false, error: "Your cart is empty." };
  }

  for (const step of CHECKOUT_STEPS) {
    if (step.id === "review") continue;
    const errors = validateStep(step.id);
    if (Object.keys(errors).length > 0) {
      stepErrors.value = errors;
      currentStepId.value = step.id;
      return { ok: false, error: "Please finish the highlighted step." };
    }
    markCompleted(step.id);
  }

  if (draft.value.createAccountAfterOrder && !isSignedIn.value) {
    const result = await signUp(
      draft.value.email,
      draft.value.newAccountPassword,
      draft.value.shippingAddress.fullName,
    );
    if (!result.ok) {
      currentStepId.value = "payment";
      stepErrors.value = { newAccountPassword: result.error };
      return { ok: false, error: result.error };
    }
  }

  isSubmitting.value = true;
  try {
    const method = selectedShippingMethod.value;
    const lines: CartLineView[] = cartLines.value.map((line) => ({
      key: line.key,
      product: { ...line.product },
      quantity: line.quantity,
    }));

    const order: PlacedOrder = {
      id: createOrderId(),
      createdAt: new Date().toISOString(),
      email: draft.value.email.trim().toLowerCase(),
      customerType: isSignedIn.value ? "account" : "guest",
      lines,
      shippingAddress: { ...draft.value.shippingAddress },
      billingAddress: resolveBillingAddress(),
      shippingMethodId: method?.id ?? "standard",
      shippingMethodLabel: method?.label ?? "Standard",
      paymentMethod: draft.value.paymentMethod,
      totals: { ...orderTotals.value },
    };

    saveOrder(order);
    clearCart();
    markCompleted("review");
    resetCheckout();
    if (isSignedIn.value && user.value) {
      /* Keep session; only wipe checkout draft. */
    }
    return { ok: true, order };
  } finally {
    isSubmitting.value = false;
  }
}

export function useCheckout() {
  return {
    draft,
    currentStepId,
    currentStepIndex,
    completedStepIds,
    stepErrors,
    isSubmitting,
    steps: CHECKOUT_STEPS,
    shippingMethods: SHIPPING_METHODS,
    freeShippingMin: FREE_SHIPPING_MIN,
    selectedShippingMethod,
    shippingAmount,
    taxAmount,
    orderTotals,
    updateDraft,
    updateShippingAddress,
    updateBillingAddress,
    isStepCompleted,
    canVisitStep,
    goToStep,
    advanceFrom,
    completeIdentity,
    bootstrapCheckout,
    resetCheckout,
    uncompleteFrom,
    validateStep,
    placeOrder,
    resolveBillingAddress,
  };
}
