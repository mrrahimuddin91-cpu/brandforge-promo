import { connection, NextResponse } from "next/server";
import {
  getMongoDeliveryOptions,
  saveMongoDeliveryOptions,
} from "@/lib/mongo-store";
import { DEFAULT_DELIVERY_OPTIONS, type DeliveryOption } from "@/lib/delivery";
import { adminSecretOk } from "@/lib/mongo-auth";

// Delivery options (v8.5) — MongoDB-first, seeded defaults as fallback.
// GET /api/delivery-options — public: the storefront picker needs them.
// PUT /api/delivery-options — admin only, {options}: validated with
//     validateDeliveryOptions (exactly one default, at least one active).
export async function GET() {
  await connection();
  const options = await getMongoDeliveryOptions();
  if (options === null || options.length === 0) {
    return NextResponse.json({ source: "seed", options: DEFAULT_DELIVERY_OPTIONS });
  }
  return NextResponse.json({ source: "mongodb", options });
}

export async function PUT(req: Request) {
  await connection();
  if (!adminSecretOk(req)) {
    return NextResponse.json({ ok: false, error: "Not authorised." }, { status: 401 });
  }
  let body: { options?: DeliveryOption[] };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }
  if (!Array.isArray(body.options)) {
    return NextResponse.json({ ok: false, error: "options must be a list." }, { status: 400 });
  }
  try {
    const saved = await saveMongoDeliveryOptions(body.options);
    return NextResponse.json({ ok: true, options: saved });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not save delivery options.";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
