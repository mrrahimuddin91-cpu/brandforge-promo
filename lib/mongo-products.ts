// BrandForge Promo — MongoDB product layer (v8.4).
// Server-only. The storefront reads products MongoDB-first, with the
// seeded catalogue (lib/data.ts via seedManagedProducts) as fallback:
//   MongoDB configured + products collection non-empty  -> MongoDB wins
//   MongoDB unconfigured, unreachable, or empty         -> seed catalogue
// The connection string is read ONLY from process.env.MONGODB_URI
// (lib/mongo.ts) — it is never stored in the repo, returned by any
// route, or logged here.
// The Mongo document shape is the same one scripts/seed-mongo.mjs
// writes: {_id: slug, sku, name, shortName, fromPrice, minQty,
// material, printMethod, description, bestFor, colour, category,
// tiers: [{qty, price}]}. Admin-only ManagedProduct fields (status,
// featured, sortOrder, specs, meta, image) are rebuilt from the seed
// template for that slug, so a Mongo product renders exactly like a
// seeded one; a product that exists ONLY in MongoDB gets the same
// fields built from its document.
import { getDb, isMongoConfigured } from "./mongo";
import {
  PRODUCT_IMAGES,
  seedManagedProducts,
  type ManagedProduct,
  type ProductCategory,
  type ProductStatus,
} from "./admin";
import {
  ATTACHMENTS,
  BAND_COLOURS,
  LENGTHS,
  money,
  WIDTHS,
  type PriceTier,
} from "./data";

export type MongoProductDoc = {
  _id: string;
  slug?: string;
  sku?: string;
  name?: string;
  shortName?: string;
  fromPrice?: number;
  minQty?: number;
  material?: string;
  printMethod?: string;
  description?: string;
  bestFor?: string[];
  colour?: string;
  category?: string;
  tiers?: PriceTier[];
};

const PRODUCTS_COLLECTION = "products";

/** The document shape stored in brandforge.products (same as the seed script). */
export function managedToMongoDoc(p: ManagedProduct): MongoProductDoc {
  return {
    _id: p.slug,
    sku: p.sku,
    name: p.name,
    shortName: p.shortName,
    fromPrice: p.fromPrice,
    minQty: p.minQty,
    material: p.material,
    printMethod: p.printMethod,
    description: p.description,
    bestFor: [...p.bestFor],
    colour: p.colour,
    category: p.category,
    tiers: [...p.tiers]
      .sort((a, b) => a.qty - b.qty)
      .map((t) => ({ qty: t.qty, price: t.price })),
  };
}

function isValidCategory(c: unknown): c is ProductCategory {
  return (
    typeof c === "string" &&
    [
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
    ].includes(c)
  );
}

/** Build a full ManagedProduct for a doc with no seed template (Mongo-only product). */
function buildManagedFromDoc(doc: MongoProductDoc): ManagedProduct {
  const slug = doc._id;
  const category: ProductCategory = isValidCategory(doc.category) ? doc.category : "Corporate Gift";
  const isLanyard = category === "Lanyards";
  const name = doc.name ?? slug;
  const tiers = doc.tiers?.length ? [...doc.tiers].sort((a, b) => a.qty - b.qty) : [{ qty: 1, price: doc.fromPrice ?? 0.5 }];
  return {
    slug,
    sku: doc.sku ?? "",
    name,
    shortName: doc.shortName ?? name,
    fromPrice: doc.fromPrice ?? tiers[tiers.length - 1].price,
    minQty: doc.minQty ?? 1,
    material: doc.material ?? "",
    printMethod: doc.printMethod ?? "",
    description: doc.description ?? "",
    bestFor: doc.bestFor ?? [],
    colour: doc.colour ?? "#2563eb",
    tiers,
    id: slug,
    category,
    status: "Active" as ProductStatus,
    featured: false,
    sortOrder: 1000,
    shortDescription: doc.description ?? "",
    compareAtPrice: null,
    lengths: isLanyard ? [...LENGTHS] : [],
    widths: isLanyard ? WIDTHS.map((w) => w.label) : [],
    colours: isLanyard ? BAND_COLOURS.map((c) => c.name) : [],
    attachments: isLanyard ? ATTACHMENTS.map((a) => a.label) : [],
    features: [
      ...(doc.bestFor ?? []).map((b) => `Great for ${b.toLowerCase()}`),
      "Free digital proof included",
      "Made to order — shipped fast",
    ],
    specifications: [
      { key: "Material", value: doc.material ?? "" },
      { key: "Print method", value: doc.printMethod ?? "" },
      { key: "Minimum quantity", value: String(doc.minQty ?? 1) },
    ],
    metaTitle: `${name} — BrandForge Promo`,
    metaDescription: `${doc.description ?? ""} From ${money(doc.fromPrice ?? tiers[tiers.length - 1].price)} each, minimum ${doc.minQty ?? 1}.`,
    metaKeywords: `custom ${name.toLowerCase()}, personalised ${name.toLowerCase()}, bulk ${name.toLowerCase()}`,
    ogTitle: `${name} — BrandForge Promo`,
    ogDescription: doc.description ?? "",
    badge: "",
    imageDataUrl: PRODUCT_IMAGES[slug] ?? "",
  };
}

/** Overlay a Mongo doc onto its seed template (Mongo catalogue fields win). */
export function mongoDocToManaged(doc: MongoProductDoc, seedBySlug: Map<string, ManagedProduct>): ManagedProduct {
  const slug = doc._id;
  const seed = seedBySlug.get(slug);
  if (!seed) return buildManagedFromDoc(doc);
  const tiers = doc.tiers?.length ? [...doc.tiers].sort((a, b) => a.qty - b.qty) : seed.tiers;
  return {
    ...seed,
    name: doc.name ?? seed.name,
    shortName: doc.shortName ?? seed.shortName,
    sku: doc.sku ?? seed.sku,
    fromPrice: doc.fromPrice ?? seed.fromPrice,
    minQty: doc.minQty ?? seed.minQty,
    material: doc.material ?? seed.material,
    printMethod: doc.printMethod ?? seed.printMethod,
    description: doc.description ?? seed.description,
    bestFor: doc.bestFor ?? seed.bestFor,
    colour: doc.colour ?? seed.colour,
    // Lanyards have no category in the export file (""), so only a
    // non-empty, valid category from Mongo overrides the seed's.
    category: isValidCategory(doc.category) ? doc.category : seed.category,
    tiers,
    shortDescription: doc.description ?? seed.shortDescription,
  };
}

/**
 * Products from MongoDB, or null when MongoDB is not configured or
 * cannot be reached (caller falls back to the seed catalogue).
 * Returns [] when MongoDB answers but the products collection is empty.
 */
export async function getMongoProducts(): Promise<ManagedProduct[] | null> {
  if (!isMongoConfigured()) return null;
  try {
    const db = await getDb();
    const docs = (await db.collection(PRODUCTS_COLLECTION).find().toArray()) as unknown as MongoProductDoc[];
    const seedBySlug = new Map(seedManagedProducts().map((p) => [p.slug, p]));
    return docs.map((d) => mongoDocToManaged(d, seedBySlug));
  } catch {
    return null;
  }
}

/** Catalogue, MongoDB-first with seed fallback. Never throws. */
export async function getCatalogueProducts(): Promise<ManagedProduct[]> {
  try {
    const mongo = await getMongoProducts();
    if (mongo && mongo.length > 0) return mongo;
  } catch {
    // Fall through to the seed catalogue below.
  }
  return seedManagedProducts();
}

/**
 * Upsert the seeded catalogue into brandforge.products (safe to re-run:
 * one document per slug, no duplicates). Returns counts.
 */
export async function seedMongoProducts(): Promise<{ upserted: number; updated: number; total: number }> {
  const db = await getDb();
  const col = db.collection<MongoProductDoc>(PRODUCTS_COLLECTION);
  let upserted = 0;
  let updated = 0;
  for (const p of seedManagedProducts()) {
    const doc = managedToMongoDoc(p);
    const res = await col.updateOne({ _id: doc._id }, { $set: doc }, { upsert: true });
    if (res.upsertedCount > 0) upserted += 1;
    else if (res.modifiedCount > 0) updated += 1;
  }
  const total = await col.countDocuments();
  return { upserted, updated, total };
}
