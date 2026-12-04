// BrandForge Promo — client API layer for the MongoDB store (v8.5).
// Every function here is best-effort: it returns null / false when the
// API is unreachable or MongoDB is unconfigured, and the caller keeps
// using the browser localStorage store. Nothing here ever throws for a
// missing database — the store must work offline exactly as before.
//
// Admin writes use the demo admin password as the API secret (the same
// demo-grade gate as /admin itself: ADMIN_PASSWORD in lib/admin.ts, or
// SEED_SECRET in Netlify when set — the server accepts either). The
// password is already in the client bundle for the admin gate, so this
// adds no new exposure; it is NOT production auth.
"use client";

import {
  ADMIN_PASSWORD,
  loadOrders,
  saveOrders,
  type Order,
  type StoreSettings,
} from "./admin";
import {
  DEFAULT_DELIVERY_OPTIONS,
  type DeliveryOption,
} from "./delivery";
import {
  seedConfigOptions,
  type ConfigOption,
} from "./options";

export const ADMIN_SECRET = ADMIN_PASSWORD;

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(url, init);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function adminInit(method: string, body?: unknown): RequestInit {
  return {
    method,
    headers: {
      "Content-Type": "application/json",
      "x-admin-secret": ADMIN_SECRET,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  };
}

// ---- Orders ----

export type OrdersApiResponse = { source: "mongodb" | "local"; orders: Order[] };

export async function fetchMongoOrders(): Promise<Order[] | null> {
  const data = await fetchJson<OrdersApiResponse>(
    `/api/orders?secret=${encodeURIComponent(ADMIN_SECRET)}`,
    { cache: "no-store" },
  );
  if (!data || data.source !== "mongodb") return null;
  return data.orders;
}

export async function fetchMongoOrder(ref: string): Promise<Order | null> {
  const data = await fetchJson<{ order: Order }>(`/api/orders/${encodeURIComponent(ref)}`, {
    cache: "no-store",
  });
  return data?.order ?? null;
}

/** Save an order to MongoDB via the API. Returns true when it was stored. */
export async function createOrderInApi(order: Order): Promise<boolean> {
  const data = await fetchJson<{ ok?: boolean }>("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(order),
  });
  return data?.ok === true;
}

/** Patch one order in MongoDB (status, payment, delivery…). Best effort. */
export async function patchOrderInApi(ref: string, patch: Partial<Order>): Promise<boolean> {
  const data = await fetchJson<{ ok?: boolean }>(
    `/api/orders/${encodeURIComponent(ref)}`,
    adminInit("PATCH", patch),
  );
  return data?.ok === true;
}

/** Local save + MongoDB save (fire-and-forget for the server part). */
export function addOrderEverywhere(order: Order): void {
  const current = loadOrders().filter((o) => !o.isSample);
  saveOrders([order, ...current]);
  void createOrderInApi(order);
}

/** Local patch + MongoDB patch (fire-and-forget for the server part). */
export function updateOrderEverywhere(ref: string, patch: Partial<Order>): void {
  saveOrders(loadOrders().map((o) => (o.ref === ref ? { ...o, ...patch } : o)));
  void patchOrderInApi(ref, patch);
}

export function updateOrderStatusEverywhere(ref: string, status: Order["status"]): void {
  updateOrderEverywhere(ref, { status });
}

/**
 * Merge MongoDB orders into the browser list (same rule as products in
 * v8.4): MongoDB wins for a ref it has, local-only orders are kept
 * (they exist only in this browser — e.g. orders placed before the
 * MongoDB switch), samples stay local-only and are never sent to MongoDB.
 */
export function mergeMongoOrders(local: Order[], mongo: Order[] | null): Order[] {
  if (!mongo || mongo.length === 0) return local;
  const mongoByRef = new Map(mongo.map((o) => [o.ref, o]));
  const merged = local.map((o) => mongoByRef.get(o.ref) ?? o);
  const localRefs = new Set(local.map((o) => o.ref));
  return [...merged, ...mongo.filter((o) => !localRefs.has(o.ref))];
}

// ---- Delivery options ----

export async function fetchMongoDeliveryOptions(): Promise<DeliveryOption[] | null> {
  const data = await fetchJson<{ source: string; options: DeliveryOption[] }>(
    "/api/delivery-options",
    { cache: "no-store" },
  );
  if (!data || data.source !== "mongodb" || data.options.length === 0) return null;
  return data.options;
}

export async function saveDeliveryOptionsToApi(options: DeliveryOption[]): Promise<boolean> {
  const data = await fetchJson<{ ok?: boolean }>(
    "/api/delivery-options",
    adminInit("PUT", { options }),
  );
  return data?.ok === true;
}

function sameDelivery(a: DeliveryOption[], b: DeliveryOption[]): boolean {
  return JSON.stringify([...a].sort((x, y) => x.id.localeCompare(y.id))) ===
    JSON.stringify([...b].sort((x, y) => x.id.localeCompare(y.id)));
}

/** MongoDB wins when the browser still holds the untouched defaults. */
export function mergeMongoDeliveryOptions(
  local: DeliveryOption[],
  mongo: DeliveryOption[] | null,
): DeliveryOption[] {
  if (!mongo || mongo.length === 0) return local;
  if (sameDelivery(local, DEFAULT_DELIVERY_OPTIONS)) return mongo;
  return local;
}

// ---- Configurator options ----

export async function fetchMongoConfigOptions(): Promise<ConfigOption[] | null> {
  const data = await fetchJson<{ source: string; options: ConfigOption[] }>(
    "/api/config-options",
    { cache: "no-store" },
  );
  if (!data || data.source !== "mongodb" || data.options.length === 0) return null;
  return data.options;
}

export async function saveConfigOptionsToApi(options: ConfigOption[]): Promise<boolean> {
  const data = await fetchJson<{ ok?: boolean }>(
    "/api/config-options",
    adminInit("PUT", { options }),
  );
  return data?.ok === true;
}

function sameConfig(a: ConfigOption[], b: ConfigOption[]): boolean {
  return JSON.stringify([...a].sort((x, y) => x.id.localeCompare(y.id))) ===
    JSON.stringify([...b].sort((x, y) => x.id.localeCompare(y.id)));
}

export function mergeMongoConfigOptions(
  local: ConfigOption[],
  mongo: ConfigOption[] | null,
): ConfigOption[] {
  if (!mongo || mongo.length === 0) return local;
  if (sameConfig(local, seedConfigOptions())) return mongo;
  return local;
}

// ---- Customers ----

export type CustomerRow = {
  name: string;
  email: string;
  company: string;
  phone: string;
  orderCount: number;
  totalSpent: number;
  lastOrder: string;
  firstOrder: string;
  isSample: boolean;
};

export async function fetchMongoCustomers(): Promise<CustomerRow[] | null> {
  const data = await fetchJson<{ source: string; customers: CustomerRow[] }>(
    `/api/customers?secret=${encodeURIComponent(ADMIN_SECRET)}`,
    { cache: "no-store" },
  );
  if (!data || data.source !== "mongodb") return null;
  return data.customers;
}

// ---- Settings ----

export async function fetchMongoSettings(): Promise<StoreSettings | null> {
  const data = await fetchJson<{ source: string; settings: StoreSettings }>(
    "/api/settings",
    { cache: "no-store" },
  );
  if (!data || data.source !== "mongodb") return null;
  return data.settings;
}

export async function saveSettingsToApi(settings: StoreSettings): Promise<boolean> {
  const data = await fetchJson<{ ok?: boolean }>(
    "/api/settings",
    adminInit("PUT", { settings }),
  );
  return data?.ok === true;
}
