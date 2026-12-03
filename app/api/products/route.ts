import { connection, NextResponse } from "next/server";
import { getMongoProducts } from "@/lib/mongo-products";
import { seedManagedProducts } from "@/lib/admin";

// Public product catalogue (v8.4) — MongoDB-first, seed fallback.
// GET returns {source: "mongodb" | "seed", count, products} where
// products are full ManagedProduct objects. When MongoDB is not
// configured, unreachable, or empty, the seeded catalogue is returned,
// so the storefront works exactly as before with no database at all.
// No connection string is ever returned — only product data.
export async function GET() {
  await connection(); // request-time: MongoDB may be seeded after deploy
  try {
    const mongo = await getMongoProducts();
    if (mongo && mongo.length > 0) {
      return NextResponse.json({ source: "mongodb", count: mongo.length, products: mongo });
    }
  } catch {
    // Fall through to the seed catalogue below.
  }
  const seed = seedManagedProducts();
  return NextResponse.json({ source: "seed", count: seed.length, products: seed });
}
