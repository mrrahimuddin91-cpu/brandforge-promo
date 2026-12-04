import { connection, NextResponse } from "next/server";
import { isMongoConfigured } from "@/lib/mongo";
import {
  getMongoOrders,
  upsertMongoOrder,
  validateOrder,
} from "@/lib/mongo-store";
import type { Order } from "@/lib/admin";
import { adminSecretOk } from "@/lib/mongo-auth";

// Orders (v8.5) — MongoDB-first, localStorage fallback in the browser.
// GET  /api/orders?secret=…  (admin) -> {source: "mongodb", orders} —
//      newest first. Without MongoDB: {source: "local", orders: []} and
//      the admin keeps reading its browser store.
// POST /api/orders            (public checkout) — creates one order.
//      The order is validated server-side (items exist, minimums, tier
//      price + add-on cap, totals re-derived) and upserted by ref, so a
//      double submit cannot create a duplicate. Also upserts the
//      customer record. Sample orders are never POSTed here.
export async function GET(req: Request) {
  await connection();
  if (!adminSecretOk(req)) {
    return NextResponse.json({ ok: false, error: "Not authorised." }, { status: 401 });
  }
  const orders = await getMongoOrders();
  if (orders === null) {
    return NextResponse.json({ source: "local", orders: [] });
  }
  return NextResponse.json({ source: "mongodb", orders });
}

export async function POST(req: Request) {
  await connection();
  if (!isMongoConfigured()) {
    // No database configured: the buyer flow must not break. The order
    // is already saved in the browser by the checkout page; the API
    // simply reports that there was nowhere server-side to store it.
    return NextResponse.json({ ok: false, error: "Database not configured." }, { status: 503 });
  }
  let order: Order;
  try {
    order = (await req.json()) as Order;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }
  if (order.isSample) {
    return NextResponse.json({ ok: false, error: "Sample orders are not stored in the database." }, { status: 400 });
  }
  const error = await validateOrder(order);
  if (error) {
    return NextResponse.json({ ok: false, error }, { status: 400 });
  }
  try {
    await upsertMongoOrder(order);
    return NextResponse.json({ ok: true, ref: order.ref });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not save the order.";
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
