// BrandForge Promo — admin data layer (v2).
// v1 persistence is the browser only (localStorage): orders, product
// overrides and settings live in this browser/device until the Medusa
// backend replaces them with server storage. Nothing here is real auth,
// real email or real payments — see the notes in /admin/settings.

import { LANYARDS, money, type LanyardProduct } from "./data";

// Demo gate only — NOT production auth. Replace with real auth + Medusa.
export const ADMIN_PASSWORD = "brandforge-admin";
export const ADMIN_AUTH_KEY = "brandforge-admin-auth";

export const ORDERS_KEY = "brandforge_orders";
export const PRODUCT_OVERRIDES_KEY = "brandforge_product_overrides";
export const SETTINGS_KEY = "brandforge_settings";

export const ORDER_STATUSES = [
  "New",
  "Proof Sent",
  "Proof Approved",
  "In Production",
  "Shipped",
  "Delivered",
  "Cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type OrderItem = {
  productSlug: string;
  productName: string;
  sku: string;
  configSummary: string;
  unitPrice: number;
  qty: number;
  logoName?: string;
};

export type Order = {
  ref: string;
  date: string; // ISO string
  name: string;
  email: string;
  company: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  status: OrderStatus;
  isSample?: boolean;
  revisionsUsed?: number;
};

export const SAMPLE_ORDERS: Order[] = [
  {
    ref: "BF-100001",
    date: "2026-11-20T10:15:00.000Z",
    name: "Sarah Mitchell",
    email: "sarah@acmecorp.example",
    company: "Acme Corp",
    items: [
      {
        productSlug: "dye-sublimation",
        productName: "Dye Sublimation Lanyards",
        sku: "L01",
        configSummary: '36 in · 3/4" · Bulldog Clip · Band: Navy · Imprint: White · Text: "ACME 2026"',
        unitPrice: 0.55,
        qty: 100,
        logoName: "acme-logo.pdf (84 KB)",
      },
    ],
    subtotal: 55,
    shipping: 9.99,
    total: 64.99,
    status: "Proof Sent",
    isSample: true,
    revisionsUsed: 1,
  },
  {
    ref: "BF-100002",
    date: "2026-11-22T14:40:00.000Z",
    name: "James Carter",
    email: "james@riversidehigh.example",
    company: "Riverside High School",
    items: [
      {
        productSlug: "woven",
        productName: "Woven Lanyards",
        sku: "L04",
        configSummary: '36 in · 5/8" · Breakaway · Band: Royal Blue · Imprint: White',
        unitPrice: 0.7,
        qty: 250,
      },
      {
        productSlug: "polyester",
        productName: "Polyester Lanyards",
        sku: "L02",
        configSummary: '36 in · 5/8" · J-Hook · Band: Black · Imprint: Gold',
        unitPrice: 0.75,
        qty: 100,
      },
    ],
    subtotal: 250,
    shipping: 0,
    total: 250,
    status: "In Production",
    isSample: true,
    revisionsUsed: 0,
  },
  {
    ref: "BF-100003",
    date: "2026-11-25T09:05:00.000Z",
    name: "Priya Nair",
    email: "priya@northside-nonprofit.example",
    company: "Northside Nonprofit",
    items: [
      {
        productSlug: "polyester",
        productName: "Polyester Lanyards",
        sku: "L02",
        configSummary: '36 in · 3/4" · Carabiner · Band: Green · Imprint: White · Text: "Volunteer"',
        unitPrice: 0.95,
        qty: 50,
      },
    ],
    subtotal: 47.5,
    shipping: 9.99,
    total: 57.49,
    status: "New",
    isSample: true,
    revisionsUsed: 0,
  },
];

function readJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(value));
}

/** Orders in storage, or the labelled samples when nothing has been saved yet. */
export function loadOrders(): Order[] {
  const stored = readJson<Order[]>(ORDERS_KEY);
  if (stored) return stored;
  return SAMPLE_ORDERS;
}

/** True when the orders shown are the built-in samples (nothing saved yet). */
export function ordersAreSamples(): boolean {
  if (typeof window === "undefined") return true;
  return localStorage.getItem(ORDERS_KEY) === null;
}

export function saveOrders(orders: Order[]) {
  writeJson(ORDERS_KEY, orders);
}

export function clearSampleOrders() {
  writeJson(ORDERS_KEY, []);
}

export function addOrder(order: Order) {
  const current = loadOrders().filter((o) => !o.isSample);
  // Once a real order exists, samples stop showing.
  saveOrders([order, ...current]);
}

export function updateOrderStatus(ref: string, status: OrderStatus) {
  saveOrders(loadOrders().map((o) => (o.ref === ref ? { ...o, status } : o)));
}

export function moneyOf(n: number) {
  return money(n);
}

// ---- Product overrides ----

export type ProductOverride = {
  fromPrice?: number;
  minQty?: number;
  active?: boolean;
};

export function loadProductOverrides(): Record<string, ProductOverride> {
  return readJson<Record<string, ProductOverride>>(PRODUCT_OVERRIDES_KEY) ?? {};
}

export function saveProductOverrides(overrides: Record<string, ProductOverride>) {
  writeJson(PRODUCT_OVERRIDES_KEY, overrides);
}

/** Apply an override to a product: from-price replaces the top tier price. */
export function withOverride(product: LanyardProduct, ov?: ProductOverride): LanyardProduct {
  if (!ov) return product;
  const tiers = [...product.tiers];
  if (ov.fromPrice !== undefined && tiers.length > 0) {
    tiers[tiers.length - 1] = { ...tiers[tiers.length - 1], price: ov.fromPrice };
  }
  return {
    ...product,
    fromPrice: ov.fromPrice ?? product.fromPrice,
    minQty: ov.minQty ?? product.minQty,
    tiers,
  };
}

export function getEffectiveProducts(): LanyardProduct[] {
  const overrides = loadProductOverrides();
  return LANYARDS.map((p) => withOverride(p, overrides[p.slug]));
}

// ---- Settings ----

export type StoreSettings = {
  storeName: string;
  contactEmail: string;
  freeShippingThreshold: number;
  supportNote: string;
};

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: "BrandForge Promo",
  contactEmail: "sales@brandforgepromo.com",
  freeShippingThreshold: 99,
  supportNote:
    "Phone, email and chat with people who know promo products. Proofs are free and sent within 2–4 business hours.",
};

export function loadSettings(): StoreSettings {
  return { ...DEFAULT_SETTINGS, ...(readJson<Partial<StoreSettings>>(SETTINGS_KEY) ?? {}) };
}

export function saveSettings(settings: StoreSettings) {
  writeJson(SETTINGS_KEY, settings);
}
