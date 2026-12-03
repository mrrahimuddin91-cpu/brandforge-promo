import { connection, NextResponse } from "next/server";
import { getMongoStatus } from "@/lib/mongo";

// MongoDB connection status for the admin (v8.3.1). Returns ONLY whether
// MONGODB_URI is present and whether the cluster answers a ping, plus the
// database name and every collection with its document count
// ({configured, connected, database: "brandforge", collections: {products: N}}),
// or {configured: false} when no env var is set.
// The connection string itself is NEVER returned, logged or sent to
// the browser — same rule as the Stripe secret key.
export async function GET() {
  await connection(); // request-time: env var may change after deploy
  return NextResponse.json(await getMongoStatus());
}
