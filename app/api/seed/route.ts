import { NextResponse } from "next/server";
import { ADMIN_PASSWORD } from "@/lib/admin";
import { isMongoConfigured } from "@/lib/mongo";
import { seedMongoProducts } from "@/lib/mongo-products";
import { seedMongoStore } from "@/lib/mongo-store";

// One-time / re-runnable seed (v8.4). Runs ON Netlify, where
// MONGODB_URI already lives, so the connection string never has to
// leave Netlify, enter chat, or be typed into a shell anywhere else.
//   POST /api/seed  {"secret": "<admin password>"}
//   -> {ok: true, upserted, updated, total, deliveryOptions, configOptions}
// Upserts the seeded catalogue (111 products + tier pricing) by slug,
// so re-running it is safe and never creates duplicates. Delivery and
// configurator options are seeded only when their collections are EMPTY,
// so re-running never overwrites an admin change made in MongoDB.
// Orders are never seeded: sample orders stay local-only by design, and
// real orders live only in the buyer's browser until placed through the
// MongoDB checkout.
//
// Protection — demo-grade, same as the admin gate: the secret is the
// existing admin password (ADMIN_PASSWORD, "brandforge-admin") unless a
// SEED_SECRET env var is set in Netlify, in which case that wins.
// This is NOT production auth (same caveat as the admin demo gate in
// lib/admin.ts): set SEED_SECRET in Netlify, or replace this with real
// auth, before treating the store as production. The secret is checked
// server-side only and is never returned or logged.
export async function POST(req: Request) {
  let body: { secret?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }
  const expected = process.env.SEED_SECRET || ADMIN_PASSWORD;
  if (typeof body.secret !== "string" || body.secret !== expected) {
    return NextResponse.json({ ok: false, error: "Not authorised." }, { status: 401 });
  }
  if (!isMongoConfigured()) {
    return NextResponse.json(
      { ok: false, error: "MONGODB_URI is not set. Add it in Netlify → Site settings → Environment variables, then redeploy." },
      { status: 503 },
    );
  }
  try {
    const { upserted, updated, total } = await seedMongoProducts();
    const store = await seedMongoStore();
    return NextResponse.json({
      ok: true,
      upserted,
      updated,
      total,
      deliveryOptions: store.deliveryOptions,
      configOptions: store.configOptions,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Seeding failed.";
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
