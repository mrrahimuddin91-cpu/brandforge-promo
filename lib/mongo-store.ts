// BrandForge Promo — MongoDB store layer for everything that is not
// products (v8.5). Server-only. Collections in the `brandforge` database:
//   orders          {_id: ref "BF-xxxxxx", ...Order} — one doc per order
//   customers       {_id: email (lowercase), name, email, company, phone,
//                    orderCount, totalSpent, lastOrder, firstOrder, isSample}
//                   — upserted from each order; the Customers page reads it
//   deliveryOptions {_id: option id, label, days, extraCharge, active, isDefault}
//   configOptions   {_id: option id, group, label, add, hex, active, sortOrder}
//   settings        {_id: "store", ...StoreSettings} — publishable key only.
//                   A Stripe SECRET key is NEVER stored here: saveMongoSettings
//                   rejects any value that looks like one.
// The connection string is read ONLY from process.env.MONGODB_URI
// (lib/mongo.ts) — never stored in the repo, returned by any route, or
// logged. Every getter returns null / [] when MongoDB is unconfigured or
// unreachable, so callers fall back to the browser localStorage store.
import { getDb, isMongoConfigured } from "./mongo";
import {
  DEFAULT_SETTINGS,
  ORDER_STATUSES,
  type Order,
  type OrderStatus,
  type StoreSettings,
} from "./admin";
import { getCatalogueProducts } from "./mongo-products";
import {
  DEFAULT_DELIVERY_OPTIONS,
  validateDeliveryOptions,
  type DeliveryOption,
} from "./delivery";
import {
  seedConfigOptions,
  validateConfigOptions,
  type ConfigOption,
} from "./options";
import { shippingFor } from "./data";

export const ORDERS_COLLECTION = "orders";
export const CUSTOMERS_COLLECTION = "customers";
export const DELIVERY_OPTIONS_COLLECTION = "deliveryOptions";
export const CONFIG_OPTIONS_COLLECTION = "configOptions";
export const SETTINGS_COLLECTION = "settings";

export type CustomerDoc = {
  _id: string; // email, lowercased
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

export type SettingsDoc = StoreSettings & { _id: string };

function stripId<T extends { _id?: unknown }>(doc: T): Omit<T, "_id"> {
  const rest = { ...(doc as Record<string, unknown>) };
  delete rest._id;
  return rest as Omit<T, "_id">;
}

/** Order doc as stored: the ref IS the document id. */
export function orderToDoc(order: Order): Order & { _id: string } {
  return { ...order, _id: order.ref };
}

export function docToOrder(doc: Record<string, unknown>): Order {
  const rest = { ...doc };
  delete rest._id;
  return rest as unknown as Order;
}

function isValidStatus(s: unknown): s is OrderStatus {
  return typeof s === "string" && (ORDER_STATUSES as readonly string[]).includes(s);
}

/**
 * Validate a client-built order before it is stored (same price discipline
 * as /api/checkout: items must exist, meet the minimum, and the unit price
 * must be the tier price plus at most the width+attachment add-on cap).
 * Totals are re-derived server-side; a mismatch is rejected. Returns an
 * error string, or null when the order is valid.
 */
export async function validateOrder(order: Order): Promise<string | null> {
  if (!order || typeof order !== "object") return "Invalid order.";
  if (!/^BF-\d{6}$/.test(order.ref ?? "")) return "Invalid order reference.";
  if (!order.name?.trim()) return "Customer name is required.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(order.email ?? "")) return "A valid email is required.";
  if (!Array.isArray(order.items) || order.items.length === 0) return "Order needs at least one item.";
  if (!isValidStatus(order.status)) return "Invalid order status.";
  const products = await getCatalogueProducts();
  const options = await getMongoConfigOptions();
  const cap =
    Math.max(0, ...(options ?? seedConfigOptions()).filter((o) => o.group === "widths").map((o) => o.add)) +
    Math.max(0, ...(options ?? seedConfigOptions()).filter((o) => o.group === "attachments").map((o) => o.add));
  let subtotal = 0;
  for (const item of order.items) {
    const product = products.find((p) => p.slug === item.productSlug);
    if (!product) return `Unknown product: ${item.productSlug}`;
    const qty = Math.floor(Number(item.qty));
    if (!(qty >= 1)) return `Invalid quantity for ${product.name}.`;
    if (qty < product.minQty) return `Minimum order for ${product.name} is ${product.minQty}.`;
    const tiers = [...product.tiers].sort((a, b) => a.qty - b.qty);
    let base = tiers[tiers.length - 1].price;
    for (const t of tiers) if (qty >= t.qty) base = t.price;
    const unit = Number(item.unitPrice);
    if (!Number.isFinite(unit) || unit < base - 0.001 || unit > base + cap + 0.001) {
      return `Price check failed for ${product.name} — please reload the product page and try again.`;
    }
    subtotal += unit * qty;
  }
  const shipping = shippingFor(subtotal);
  const deliveryExtra = Number(order.deliveryExtra ?? 0);
  if (Math.abs(subtotal - Number(order.subtotal)) > 0.01) return "Subtotal does not match the items.";
  if (Math.abs(shipping - Number(order.shipping)) > 0.01) return "Shipping does not match the subtotal.";
  if (Math.abs(subtotal + shipping + deliveryExtra - Number(order.total)) > 0.01) {
    return "Total does not match the items, shipping and delivery.";
  }
  return null;
}

// ---- Orders ----

export async function getMongoOrders(): Promise<Order[] | null> {
  if (!isMongoConfigured()) return null;
  try {
    const db = await getDb();
    const docs = await db
      .collection<Order & { _id: string }>(ORDERS_COLLECTION)
      .find()
      .sort({ date: -1 })
      .toArray();
    return docs.map((d) => docToOrder(d as unknown as Record<string, unknown>));
  } catch {
    return null;
  }
}

export async function getMongoOrder(ref: string): Promise<Order | null> {
  if (!isMongoConfigured()) return null;
  try {
    const db = await getDb();
    const doc = await db.collection<Order & { _id: string }>(ORDERS_COLLECTION).findOne({ _id: ref });
    return doc ? docToOrder(doc as unknown as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export async function upsertMongoOrder(order: Order): Promise<Order> {
  const db = await getDb();
  await db.collection<Order & { _id: string }>(ORDERS_COLLECTION).updateOne(
    { _id: order.ref },
    { $set: orderToDoc(order) },
    { upsert: true },
  );
  await upsertCustomerFromOrder(order);
  return order;
}

const ORDER_PATCH_FIELDS = [
  "status",
  "paymentStatus",
  "paymentMethod",
  "paymentNote",
  "stripeSessionId",
  "deliveryOptionId",
  "deliveryLabel",
  "deliveryDays",
  "deliveryExtra",
  "deliveryArrives",
  "deliveryDate",
  "poRequested",
  "notes",
  "phone",
  "name",
  "email",
  "company",
  "items",
  "subtotal",
  "shipping",
  "total",
  "totalChangedNote",
  "revisionsUsed",
] as const;

export function sanitiseOrderPatch(patch: Partial<Order>): Partial<Order> {
  const out: Partial<Order> = {};
  for (const key of ORDER_PATCH_FIELDS) {
    if (key in patch && patch[key] !== undefined) {
      if (key === "status" && !isValidStatus(patch.status)) continue;
      if (key === "paymentStatus" && !["unpaid", "pending", "paid"].includes(patch.paymentStatus ?? "")) continue;
      (out as Record<string, unknown>)[key] = patch[key];
    }
  }
  return out;
}

export async function patchMongoOrder(ref: string, patch: Partial<Order>): Promise<Order | null> {
  const clean = sanitiseOrderPatch(patch);
  if (Object.keys(clean).length === 0) return getMongoOrder(ref);
  const db = await getDb();
  const res = await db
    .collection<Order & { _id: string }>(ORDERS_COLLECTION)
    .findOneAndUpdate({ _id: ref }, { $set: clean }, { returnDocument: "after" });
  const doc = res ? docToOrder(res as unknown as Record<string, unknown>) : await getMongoOrder(ref);
  if (doc && (clean.total !== undefined || clean.email !== undefined)) {
    await upsertCustomerFromOrder(doc);
  }
  return doc;
}

// ---- Customers (maintained from orders) ----

export async function upsertCustomerFromOrder(order: Order): Promise<void> {
  const email = order.email.trim().toLowerCase();
  if (!email) return;
  const db = await getDb();
  const col = db.collection<CustomerDoc>(CUSTOMERS_COLLECTION);
  const existing = await col.findOne({ _id: email });
  if (!existing) {
    await col.insertOne({
      _id: email,
      name: order.name,
      email: order.email,
      company: order.company ?? "",
      phone: order.phone ?? "",
      orderCount: 1,
      totalSpent: order.total,
      lastOrder: order.date,
      firstOrder: order.date,
      isSample: !!order.isSample,
    });
    return;
  }
  // Recompute from the orders collection so an edited order total is
  // reflected, rather than incrementing a possibly stale counter.
  const orders = await db.collection<Order & { _id: string }>(ORDERS_COLLECTION).find({ email: order.email }).toArray();
  const mine = orders.filter((o) => (o as unknown as Order).email.trim().toLowerCase() === email);
  const totalSpent = mine.reduce((s, o) => s + Number((o as unknown as Order).total ?? 0), 0);
  const dates = mine.map((o) => (o as unknown as Order).date).sort();
  await col.updateOne(
    { _id: email },
    {
      $set: {
        name: order.name,
        company: order.company ?? existing.company,
        phone: order.phone ?? existing.phone,
        orderCount: mine.length,
        totalSpent,
        lastOrder: dates[dates.length - 1] ?? existing.lastOrder,
        firstOrder: dates[0] ?? existing.firstOrder,
        isSample: mine.every((o) => !!(o as unknown as Order).isSample),
      },
    },
  );
}

export async function getMongoCustomers(): Promise<CustomerDoc[] | null> {
  if (!isMongoConfigured()) return null;
  try {
    const db = await getDb();
    const docs = await db
      .collection<CustomerDoc>(CUSTOMERS_COLLECTION)
      .find()
      .sort({ totalSpent: -1 })
      .toArray();
    return docs;
  } catch {
    return null;
  }
}

// ---- Delivery options ----

export async function getMongoDeliveryOptions(): Promise<DeliveryOption[] | null> {
  if (!isMongoConfigured()) return null;
  try {
    const db = await getDb();
    const docs = await db.collection<DeliveryOption & { _id: string }>(DELIVERY_OPTIONS_COLLECTION).find().toArray();
    if (docs.length === 0) return [];
    return docs.map((d) => stripId(d as unknown as DeliveryOption & { _id: string })) as DeliveryOption[];
  } catch {
    return null;
  }
}

export async function saveMongoDeliveryOptions(options: DeliveryOption[]): Promise<DeliveryOption[]> {
  const errors = validateDeliveryOptions(options);
  if (errors.length > 0) throw new Error(errors[0]);
  const db = await getDb();
  const col = db.collection<DeliveryOption & { _id: string }>(DELIVERY_OPTIONS_COLLECTION);
  const ids = new Set<string>();
  for (const o of options) {
    ids.add(o.id);
    await col.updateOne({ _id: o.id }, { $set: { ...o, _id: o.id } }, { upsert: true });
  }
  await col.deleteMany({ _id: { $nin: [...ids] } });
  return options;
}

// ---- Configurator options ----

export async function getMongoConfigOptions(): Promise<ConfigOption[] | null> {
  if (!isMongoConfigured()) return null;
  try {
    const db = await getDb();
    const docs = await db.collection<ConfigOption & { _id: string }>(CONFIG_OPTIONS_COLLECTION).find().toArray();
    if (docs.length === 0) return [];
    return docs.map((d) => stripId(d as unknown as ConfigOption & { _id: string })) as ConfigOption[];
  } catch {
    return null;
  }
}

export async function saveMongoConfigOptions(options: ConfigOption[]): Promise<ConfigOption[]> {
  const errors = validateConfigOptions(options);
  if (errors.length > 0) throw new Error(errors[0]);
  const db = await getDb();
  const col = db.collection<ConfigOption & { _id: string }>(CONFIG_OPTIONS_COLLECTION);
  const ids = new Set<string>();
  for (const o of options) {
    ids.add(o.id);
    await col.updateOne({ _id: o.id }, { $set: { ...o, _id: o.id } }, { upsert: true });
  }
  await col.deleteMany({ _id: { $nin: [...ids] } });
  return options;
}

// ---- Settings ----

export async function getMongoSettings(): Promise<StoreSettings | null> {
  if (!isMongoConfigured()) return null;
  try {
    const db = await getDb();
    const doc = await db.collection<SettingsDoc>(SETTINGS_COLLECTION).findOne({ _id: "store" });
    if (!doc) return null;
    const rest = { ...(doc as Record<string, unknown>) };
    delete rest._id;
    return { ...DEFAULT_SETTINGS, ...(rest as unknown as StoreSettings) };
  } catch {
    return null;
  }
}

export async function saveMongoSettings(settings: StoreSettings): Promise<StoreSettings> {
  // A Stripe secret key must NEVER be stored here — reject anything that
  // looks like one, in any field, before it reaches the database.
  for (const value of Object.values(settings)) {
    if (typeof value === "string" && /sk_(live|test)_/.test(value)) {
      throw new Error("A Stripe secret key must never be stored — put it in the Netlify STRIPE_SECRET_KEY env var instead.");
    }
  }
  const db = await getDb();
  await db
    .collection<SettingsDoc>(SETTINGS_COLLECTION)
    .updateOne({ _id: "store" }, { $set: { ...settings, _id: "store" } }, { upsert: true });
  return settings;
}

// ---- Seed (delivery + configurator options only; products stay in
// lib/mongo-products.ts, orders are never seeded — sample orders are
// local-only by design, and real orders live only in the buyer's browser
// until they are placed through the MongoDB checkout). ----
export async function seedMongoStore(): Promise<{
  deliveryOptions: { inserted: number; total: number };
  configOptions: { inserted: number; total: number };
}> {
  const db = await getDb();
  const deliveryCol = db.collection<DeliveryOption & { _id: string }>(DELIVERY_OPTIONS_COLLECTION);
  const configCol = db.collection<ConfigOption & { _id: string }>(CONFIG_OPTIONS_COLLECTION);
  let deliveryInserted = 0;
  if ((await deliveryCol.countDocuments()) === 0) {
    const docs = DEFAULT_DELIVERY_OPTIONS.map((o) => ({ ...o, _id: o.id }));
    await deliveryCol.insertMany(docs);
    deliveryInserted = docs.length;
  }
  let configInserted = 0;
  if ((await configCol.countDocuments()) === 0) {
    const docs = seedConfigOptions().map((o) => ({ ...o, _id: o.id }));
    await configCol.insertMany(docs);
    configInserted = docs.length;
  }
  return {
    deliveryOptions: { inserted: deliveryInserted, total: await deliveryCol.countDocuments() },
    configOptions: { inserted: configInserted, total: await configCol.countDocuments() },
  };
}
