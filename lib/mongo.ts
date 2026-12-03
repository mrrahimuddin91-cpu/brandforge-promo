// BrandForge Promo — MongoDB connection (v8.3).
// Server-only: the connection string lives in the MONGODB_URI env var
// (Netlify Site settings → Environment variables). It is NEVER stored
// in the repo, the admin UI or the browser, and NEVER returned or
// logged by any route — same rule as the Stripe secret key.
// The client is cached across hot reloads / serverless invocations so
// one deployment does not open a new connection per request.
import { MongoClient, type Db } from "mongodb";

const uri = process.env.MONGODB_URI ?? "";
export const MONGO_DB_NAME = "brandforge";

declare global {
  var __brandforgeMongoClient: MongoClient | undefined;
}

export function isMongoConfigured(): boolean {
  return uri.length > 0;
}

export function getMongoClient(): MongoClient {
  if (!isMongoConfigured()) {
    throw new Error("MONGODB_URI is not set");
  }
  if (!globalThis.__brandforgeMongoClient) {
    globalThis.__brandforgeMongoClient = new MongoClient(uri, {
      serverSelectionTimeoutMS: 5000,
    });
  }
  return globalThis.__brandforgeMongoClient;
}

export async function getDb(): Promise<Db> {
  return getMongoClient().db(MONGO_DB_NAME);
}

export type MongoStatus =
  | { configured: false; mode: "not_configured" }
  | {
      configured: true;
      mode: "configured";
      connected: boolean;
      database: "brandforge";
      collections: Record<string, number>;
      productCount: number | null;
      error?: string;
    };

export async function getMongoStatus(): Promise<MongoStatus> {
  if (!isMongoConfigured()) {
    return { configured: false, mode: "not_configured" };
  }
  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    const cols = await db.listCollections().toArray();
    const collections: Record<string, number> = {};
    for (const c of cols) {
      collections[c.name] = await db.collection(c.name).countDocuments();
    }
    return {
      configured: true,
      mode: "configured",
      connected: true,
      database: MONGO_DB_NAME,
      collections,
      productCount: collections.products ?? null,
    };
  } catch (err) {
    return {
      configured: true,
      mode: "configured",
      connected: false,
      database: MONGO_DB_NAME,
      collections: {},
      productCount: null,
      error: err instanceof Error ? err.message : "Connection failed",
    };
  }
}
