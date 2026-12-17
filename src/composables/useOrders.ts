/**
 * useOrders — persists placed demo orders so the confirmation page can reload.
 *
 * Vue idea: module-scope state shared by checkout (write) and confirmation (read).
 */
import { ref } from "vue";
import type { PlacedOrder } from "@/types/checkout";

const STORAGE_KEY = "mercantile-orders";

function loadOrders(): Record<string, PlacedOrder> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Record<string, PlacedOrder>;
  } catch {
    return {};
  }
}

function persist(next: Record<string, PlacedOrder>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

const orders = ref<Record<string, PlacedOrder>>(loadOrders());

function saveOrder(order: PlacedOrder) {
  orders.value = { ...orders.value, [order.id]: order };
  persist(orders.value);
}

function getOrder(id: string): PlacedOrder | null {
  return orders.value[id] ?? null;
}

export function useOrders() {
  return {
    orders,
    saveOrder,
    getOrder,
  };
}
