import type { CartLineView } from "./cart";

/** Checkout progress steps — order matches the stepper UI. */
export type CheckoutStepId =
  "identity" | "contact" | "address" | "shipping" | "payment" | "review";

export type CheckoutIdentityMode = "guest" | "signin" | "signup";

export interface CheckoutAddress {
  fullName: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
}

export interface ShippingMethod {
  id: string;
  label: string;
  description: string;
  /** Base fee before free-shipping rules. */
  amount: number;
  estimatedDays: string;
}

export type PaymentMethodId = "card" | "cod";

export interface CheckoutDraft {
  identityMode: CheckoutIdentityMode | null;
  email: string;
  phone: string;
  shippingAddress: CheckoutAddress;
  billingSameAsShipping: boolean;
  billingAddress: CheckoutAddress;
  shippingMethodId: string | null;
  paymentMethod: PaymentMethodId;
  /** Demo card fields — never persist full PAN. */
  cardName: string;
  cardNumber: string;
  cardExpiry: string;
  cardCvc: string;
  createAccountAfterOrder: boolean;
  newAccountPassword: string;
}

export interface OrderTotals {
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
}

export interface PlacedOrder {
  id: string;
  createdAt: string;
  email: string;
  customerType: "guest" | "account";
  lines: CartLineView[];
  shippingAddress: CheckoutAddress;
  billingAddress: CheckoutAddress;
  shippingMethodId: string;
  shippingMethodLabel: string;
  paymentMethod: PaymentMethodId;
  totals: OrderTotals;
}

export interface CheckoutStepMeta {
  id: CheckoutStepId;
  label: string;
  shortLabel: string;
}

/** Empty address used when resetting the draft. */
export function emptyAddress(): CheckoutAddress {
  return {
    fullName: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "US",
    phone: "",
  };
}

export function emptyCheckoutDraft(): CheckoutDraft {
  return {
    identityMode: null,
    email: "",
    phone: "",
    shippingAddress: emptyAddress(),
    billingSameAsShipping: true,
    billingAddress: emptyAddress(),
    shippingMethodId: null,
    paymentMethod: "card",
    cardName: "",
    cardNumber: "",
    cardExpiry: "",
    cardCvc: "",
    createAccountAfterOrder: false,
    newAccountPassword: "",
  };
}

export const CHECKOUT_STEPS: CheckoutStepMeta[] = [
  { id: "identity", label: "Account", shortLabel: "Account" },
  { id: "contact", label: "Contact", shortLabel: "Contact" },
  { id: "address", label: "Shipping address", shortLabel: "Address" },
  { id: "shipping", label: "Shipping method", shortLabel: "Shipping" },
  { id: "payment", label: "Payment", shortLabel: "Payment" },
  { id: "review", label: "Review", shortLabel: "Review" },
];

export const SHIPPING_METHODS: ShippingMethod[] = [
  {
    id: "standard",
    label: "Standard",
    description: "Tracked delivery",
    amount: 5.99,
    estimatedDays: "5–7 business days",
  },
  {
    id: "express",
    label: "Express",
    description: "Priority handling",
    amount: 12.99,
    estimatedDays: "2–3 business days",
  },
];

export const FREE_SHIPPING_MIN = 50;
export const TAX_RATE = 0.08;
