// BrandForge Promo — admin data layer (v2).
// v1 persistence is the browser only (localStorage): orders, product
// overrides and settings live in this browser/device until the Medusa
// backend replaces them with server storage. Nothing here is real auth,
// real email or real payments — see the notes in /admin/settings.

import {
  ATTACHMENTS,
  BAND_COLOURS,
  CATALOG_PRODUCTS,
  LANYARDS,
  LENGTHS,
  money,
  WIDTHS,
  type LanyardProduct,
  type PriceTier,
} from "./data";

// Demo gate only — NOT production auth. Replace with real auth + Medusa.
export const ADMIN_PASSWORD = "brandforge-admin";
export const ADMIN_AUTH_KEY = "brandforge-admin-auth";

export const ORDERS_KEY = "brandforge_orders";
export const PRODUCT_OVERRIDES_KEY = "brandforge_product_overrides";
export const SETTINGS_KEY = "brandforge_settings";

export const ORDER_STATUSES = [
  "New",
  "Awaiting payment",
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
  /** Delivery option chosen for this line (v5). */
  deliveryOptionId?: string;
  deliveryLabel?: string;
  deliveryDays?: number;
  deliveryExtra?: number;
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
  /** In-hands / event date the buyer entered at checkout (v4). */
  deliveryDate?: string;
  /** Buyer asked for Net 30 / pay by PO (v4, via quote/invoice flow). */
  poRequested?: boolean;
  /** Delivery option for the whole order (v5): fastest selected line governs. */
  deliveryOptionId?: string;
  deliveryLabel?: string;
  deliveryDays?: number;
  deliveryExtra?: number;
  /** Actual delivery date, computed from the order date + deliveryDays (v5). */
  deliveryArrives?: string; // ISO date
  /** How the order is paid (v5). */
  paymentMethod?: "pay-later" | "stripe";
  paymentStatus?: "unpaid" | "pending" | "paid";
  stripeSessionId?: string;
  /** Admin note about payment, e.g. "Marked paid manually" (v6.3). */
  paymentNote?: string;
  /** Customer phone (checkout does not collect one; admin-created orders may). */
  phone?: string;
  /** Internal admin note — shown on the order detail, never to the buyer. */
  notes?: string;
  /** Where the order came from: checkout, or created by the admin (v7.4). */
  source?: "checkout" | "admin";
  /** Set on edit when a paid order's total changes (v7.4): e.g. "Total changed from $109.93 to $84.95 after payment". */
  totalChangedNote?: string;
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

/** A new, unused order ref in the same BF-xxxxxx format as checkout (v7.4). */
export function generateOrderRef(existing?: Order[]): string {
  const taken = new Set((existing ?? loadOrders()).map((o) => o.ref));
  let ref = "";
  do {
    ref = `BF-${Math.floor(100000 + Math.random() * 900000)}`;
  } while (taken.has(ref));
  return ref;
}

export function updateOrderStatus(ref: string, status: OrderStatus) {
  updateOrder(ref, { status });
}

/** Patch any fields of one order (v5: delivery option, payment status…). */
export function updateOrder(ref: string, patch: Partial<Order>) {
  saveOrders(loadOrders().map((o) => (o.ref === ref ? { ...o, ...patch } : o)));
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

// ---- Managed products (v3) ----
// The admin product store. Seeded from lib/data.ts on first load, then the
// admin is the source of truth IN THIS BROWSER (localStorage). The storefront
// reads this store client-side, so add/edit/delete in /admin/products shows
// up on the frontend in the same browser. Medusa will move this to the server.

export const PRODUCTS_V3_KEY = "brandforge_products_v3";
export const PRODUCTS_V3_MIGRATED_KEY = "brandforge_products_v3_migrated";

export const PRODUCT_CATEGORIES = [
  "Lanyards",
  "Corporate Gift",
  "Pins",
  "Drinkware",
  "Bags",
  "Flag & Banner",
  "Lanyard & Card",
  "Apparel",
  "Electronics",
  "Notebooks",
  "Towel",
  "Wristbands",
  "Stationery",
] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const PRODUCT_STATUSES = ["Active", "Draft", "Inactive"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export function categorySlug(category: string): string {
  const map: Record<string, string> = {
    Lanyards: "lanyards",
    "Corporate Gift": "corporate-gift",
    Pins: "pin",
    Drinkware: "drinkware",
    Bags: "bag",
    "Flag & Banner": "flag-banner",
    "Lanyard & Card": "lanyard-card",
    Apparel: "apparel",
    Electronics: "electronics",
    Notebooks: "notebooks",
    Towel: "towel",
    Wristbands: "wristband",
    Stationery: "stationery",
  };
  return map[category] ?? slugify(category);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export type ProductSpec = { key: string; value: string };

export type ManagedProduct = LanyardProduct & {
  id: string;
  category: ProductCategory;
  status: ProductStatus;
  featured: boolean;
  sortOrder: number;
  shortDescription: string;
  compareAtPrice: number | null;
  lengths: string[];
  widths: string[];
  colours: string[];
  attachments: string[];
  features: string[];
  specifications: ProductSpec[];
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
  ogTitle: string;
  ogDescription: string;
  badge: string;
  imageDataUrl: string;
};

export function productUrl(p: ManagedProduct): string {
  return p.category === "Lanyards" ? `/lanyards/${p.slug}` : `/products/${p.slug}`;
}

// Product photos (original AI product shots in /public/products/, Dec 1 2026).
// imageDataUrl doubles as the display-image URL: ProductCard renders it as
// an <img src> when set, falling back to the SVG placeholder otherwise.
// Add a new entry here when the next batch of photos is generated.
export const PRODUCT_IMAGES: Record<string, string> = {
  "dye-sublimation": "/products/dye-sublimation.webp",
  "cord-lanyards": "/products/cord-lanyards.webp",
  "silicone-wristbands": "/products/debossed-silicone-wristbands.webp",
  "enamel-pin": "/products/soft-enamel-pin.webp",
};

export function seedManagedProducts(): ManagedProduct[] {
  const lanyards = LANYARDS.map((p, i) => {
    const tiers = [...p.tiers].sort((a, b) => a.qty - b.qty);
    return {
      ...p,
      tiers,
      id: p.slug,
      category: "Lanyards" as ProductCategory,
      status: "Active" as ProductStatus,
      featured: true,
      sortOrder: i + 1,
      shortDescription: p.description,
      compareAtPrice: null,
      lengths: [...LENGTHS],
      widths: WIDTHS.map((w) => w.label),
      colours: BAND_COLOURS.map((c) => c.name),
      attachments: ATTACHMENTS.map((a) => a.label),
      features: [...p.bestFor.map((b) => `Great for ${b.toLowerCase()}`), "Free digital proof included", "Made to order — shipped fast"],
      specifications: [
        { key: "Material", value: p.material },
        { key: "Print method", value: p.printMethod },
        { key: "Lengths", value: "30, 36, 42, 48 in" },
        { key: "Widths", value: '5/8", 3/4", 1"' },
        { key: "Minimum quantity", value: String(p.minQty) },
      ],
      metaTitle: `${p.name} — BrandForge Promo`,
      metaDescription: `${p.description} From ${money(p.fromPrice)} each, minimum ${p.minQty}.`,
      metaKeywords: `custom ${p.shortName.toLowerCase()} lanyards, personalised lanyards, logo lanyards, bulk lanyards`,
      ogTitle: `${p.name} — BrandForge Promo`,
      ogDescription: p.description,
      badge: i === 0 ? "Bestseller" : "",
      imageDataUrl: PRODUCT_IMAGES[p.slug] ?? "",
    };
  });
  // v8: the full catalogue (80 products, 12 categories). Non-lanyards use
  // the generic buy box, so they carry no lanyard configurator options
  // (lengths / widths / colours / attachments are empty — the product edit
  // form only requires those for Lanyards).
  const catalog = CATALOG_PRODUCTS.map((p, i) => {
    const tiers = [...p.tiers].sort((a, b) => a.qty - b.qty);
    return {
      ...p,
      tiers,
      id: p.slug,
      category: p.category as ProductCategory,
      status: "Active" as ProductStatus,
      featured: false,
      sortOrder: 100 + i + 1,
      shortDescription: p.description,
      compareAtPrice: null,
      lengths: [] as string[],
      widths: [] as string[],
      colours: [] as string[],
      attachments: [] as string[],
      features: [...p.bestFor.map((b) => `Great for ${b.toLowerCase()}`), "Free digital proof included", "Made to order — shipped fast"],
      specifications: [
        { key: "Material", value: p.material },
        { key: "Print method", value: p.printMethod },
        { key: "Minimum quantity", value: String(p.minQty) },
      ],
      metaTitle: `${p.name} — BrandForge Promo`,
      metaDescription: `${p.description} From ${money(p.fromPrice)} each, minimum ${p.minQty}.`,
      metaKeywords: `custom ${p.shortName.toLowerCase()}, personalised ${p.shortName.toLowerCase()}, logo ${p.shortName.toLowerCase()}, bulk ${p.shortName.toLowerCase()}`,
      ogTitle: `${p.name} — BrandForge Promo`,
      ogDescription: p.description,
      badge: "",
      imageDataUrl: PRODUCT_IMAGES[p.slug] ?? "",
    };
  });
  return [...lanyards, ...catalog];
}

export function blankManagedProduct(): ManagedProduct {
  return {
    id: `p-${Date.now().toString(36)}`,
    slug: "",
    sku: "",
    name: "",
    shortName: "",
    category: "Lanyards",
    status: "Draft",
    featured: false,
    sortOrder: 99,
    fromPrice: 0.5,
    compareAtPrice: null,
    minQty: 1,
    material: "",
    printMethod: "",
    description: "",
    shortDescription: "",
    bestFor: [],
    colour: "#2563eb",
    tiers: [{ qty: 1, price: 0.5 }],
    lengths: [...LENGTHS],
    widths: WIDTHS.map((w) => w.label),
    colours: BAND_COLOURS.map((c) => c.name),
    attachments: ATTACHMENTS.map((a) => a.label),
    features: [],
    specifications: [],
    metaTitle: "",
    metaDescription: "",
    metaKeywords: "",
    ogTitle: "",
    ogDescription: "",
    badge: "",
    imageDataUrl: "",
  };
}

/** One-time migration of the v2 overrides (from-price / min-qty / active). */
function migrateV2Overrides(products: ManagedProduct[]): ManagedProduct[] {
  if (typeof window === "undefined") return products;
  if (localStorage.getItem(PRODUCTS_V3_MIGRATED_KEY)) return products;
  const overrides = loadProductOverrides();
  localStorage.setItem(PRODUCTS_V3_MIGRATED_KEY, "1");
  if (Object.keys(overrides).length === 0) return products;
  return products.map((p) => {
    const ov = overrides[p.slug];
    if (!ov) return p;
    const tiers = [...p.tiers];
    if (ov.fromPrice !== undefined && tiers.length > 0) {
      tiers[tiers.length - 1] = { ...tiers[tiers.length - 1], price: ov.fromPrice };
    }
    return {
      ...p,
      fromPrice: ov.fromPrice ?? p.fromPrice,
      minQty: ov.minQty ?? p.minQty,
      status: ov.active === false ? ("Inactive" as ProductStatus) : p.status,
      tiers,
    };
  });
}

/** All managed products. Server render = seed (no localStorage on server). */
export function loadManagedProducts(): ManagedProduct[] {
  if (typeof window === "undefined") return seedManagedProducts();
  const stored = readJson<ManagedProduct[]>(PRODUCTS_V3_KEY);
  if (stored && Array.isArray(stored) && stored.length > 0) {
    // v8: browsers that seeded before the full catalogue existed only have
    // the 8 lanyards stored — merge in any seeded products that are missing
    // (preserving the admin's edits to the ones they already have). A
    // product the admin deliberately deleted will reappear once, on this
    // upgrade; deleting it again after that keeps it deleted.
    const seeded = seedManagedProducts();
    const seedBySlug = new Map(seeded.map((p) => [p.slug, p]));
    const have = new Set(stored.map((p) => p.slug));
    const missing = seeded.filter((p) => !have.has(p.slug));
    // Backfill product photos into browsers that seeded before photos
    // existed: only fills a blank image, never overwrites an admin upload.
    let changed = false;
    const backfilled = stored.map((p) => {
      const seed = seedBySlug.get(p.slug);
      if (seed && !p.imageDataUrl && seed.imageDataUrl) {
        changed = true;
        return { ...p, imageDataUrl: seed.imageDataUrl };
      }
      return p;
    });
    if (missing.length === 0) {
      if (changed) writeJson(PRODUCTS_V3_KEY, backfilled);
      return backfilled;
    }
    const merged = [...backfilled, ...missing];
    writeJson(PRODUCTS_V3_KEY, merged);
    return merged;
  }
  const seeded = migrateV2Overrides(seedManagedProducts());
  writeJson(PRODUCTS_V3_KEY, seeded);
  return seeded;
}

export function saveManagedProducts(products: ManagedProduct[]) {
  writeJson(PRODUCTS_V3_KEY, products);
}

/**
 * Merge MongoDB products into the browser's product list (v8.4).
 * MongoDB is the catalogue source of truth, but an admin edit made in
 * THIS browser (localStorage) must not be silently overwritten by it:
 * - a local product identical to its seed template is unedited, so the
 *   Mongo version wins (price/name/tiers from the database);
 * - a local product that differs from its seed template was edited in
 *   the admin, so the local version wins for that slug;
 * - a local product with no Mongo counterpart (admin-added, or Mongo
 *   not seeded yet) is kept;
 * - a Mongo product with no local counterpart is added.
 * A product the admin deleted in this browser reappears from Mongo on
 * the next load (same as the v8 catalogue upgrade) — deleting it again
 * in the admin keeps it deleted only until the next Mongo merge, so
 * deletions belong in MongoDB once it is the source of truth.
 * The merged list is in-memory only: it is NOT written back to
 * localStorage, or the Mongo values would become "local edits" and
 * block every later Mongo update.
 */
function seedKeyFields(p: ManagedProduct) {
  return JSON.stringify({
    name: p.name,
    fromPrice: p.fromPrice,
    minQty: p.minQty,
    tiers: [...p.tiers].sort((a, b) => a.qty - b.qty),
    status: p.status,
    description: p.description,
    material: p.material,
    printMethod: p.printMethod,
    imageDataUrl: p.imageDataUrl,
    bestFor: p.bestFor,
  });
}

export function mergeMongoProducts(
  local: ManagedProduct[],
  mongo: ManagedProduct[],
): ManagedProduct[] {
  if (!mongo || mongo.length === 0) return local;
  const seedBySlug = new Map(seedManagedProducts().map((p) => [p.slug, p]));
  const localBySlug = new Map(local.map((p) => [p.slug, p]));
  const merged = mongo.map((m) => {
    const l = localBySlug.get(m.slug);
    if (!l) return m;
    const seed = seedBySlug.get(m.slug);
    // Unedited (identical to seed) -> Mongo wins. Edited -> local wins.
    if (seed && seedKeyFields(l) === seedKeyFields(seed)) return m;
    return l;
  });
  const mongoSlugs = new Set(mongo.map((p) => p.slug));
  return [...merged, ...local.filter((p) => !mongoSlugs.has(p.slug))];
}

export function resetManagedProducts(): ManagedProduct[] {
  const seeded = seedManagedProducts();
  saveManagedProducts(seeded);
  return seeded;
}

export function upsertManagedProduct(product: ManagedProduct): ManagedProduct[] {
  const products = loadManagedProducts();
  const idx = products.findIndex((p) => p.id === product.id);
  const next = idx >= 0
    ? products.map((p, i) => (i === idx ? product : p))
    : [...products, product];
  saveManagedProducts(next);
  return next;
}

export function deleteManagedProduct(id: string): ManagedProduct[] {
  const next = loadManagedProducts().filter((p) => p.id !== id);
  saveManagedProducts(next);
  return next;
}

export function duplicateManagedProduct(id: string): ManagedProduct | null {
  const products = loadManagedProducts();
  const src = products.find((p) => p.id === id);
  if (!src) return null;
  const baseSlug = `${src.slug}-copy`;
  let slug = baseSlug;
  let n = 2;
  while (products.some((p) => p.slug === slug)) slug = `${baseSlug}-${n++}`;
  const copy: ManagedProduct = {
    ...src,
    id: `p-${Date.now().toString(36)}`,
    slug,
    name: `${src.name} (Copy)`,
    shortName: src.shortName,
    status: "Draft",
    sortOrder: 99,
    sku: `${src.sku}-COPY`,
  };
  upsertManagedProduct(copy);
  return copy;
}

export function validateManagedProduct(
  p: ManagedProduct,
  all: ManagedProduct[],
): string[] {
  const errors: string[] = [];
  if (!p.name.trim()) errors.push("Product name is required.");
  if (!p.slug.trim()) errors.push("Slug is required.");
  else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug))
    errors.push("Slug must be lowercase letters, numbers and hyphens only.");
  else if (all.some((o) => o.slug === p.slug && o.id !== p.id))
    errors.push(`Slug "${p.slug}" is already used by another product.`);
  if (!p.sku.trim()) errors.push("SKU is required.");
  if (!(p.fromPrice > 0)) errors.push("From price must be more than $0.");
  if (!(p.minQty >= 1)) errors.push("Minimum quantity must be at least 1.");
  if (!p.tiers || p.tiers.length < 1) errors.push("Add at least one price tier.");
  else if (p.tiers.some((t) => !(t.qty >= 1) || !(t.price > 0)))
    errors.push("Every tier needs a quantity of at least 1 and a price over $0.");
  return errors;
}

export function unitPriceForManaged(p: ManagedProduct, qty: number): number {
  const tiers = [...p.tiers].sort((a, b) => a.qty - b.qty);
  let price = tiers[tiers.length - 1].price;
  for (const t of tiers) if (qty >= t.qty) price = t.price;
  return price;
}

export type { PriceTier };

// ---- Settings ----

export type StoreSettings = {
  storeName: string;
  contactEmail: string;
  freeShippingThreshold: number;
  supportNote: string;
  /** Stripe publishable key (pk_test_ / pk_live_) — public by design, safe to store. */
  stripePublishableKey: string;
  /** Label only: Test or Live. The real mode comes from which secret key is in the Netlify env var. */
  stripeMode: "test" | "live";
};

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: "BrandForge Promo",
  contactEmail: "sales@brandforgepromo.com",
  freeShippingThreshold: 99,
  supportNote:
    "Phone, email and chat with people who know promo products. Proofs are free and sent within 2–4 business hours.",
  stripePublishableKey: "",
  stripeMode: "test",
};

export function loadSettings(): StoreSettings {
  return { ...DEFAULT_SETTINGS, ...(readJson<Partial<StoreSettings>>(SETTINGS_KEY) ?? {}) };
}

export function saveSettings(settings: StoreSettings) {
  writeJson(SETTINGS_KEY, settings);
}
