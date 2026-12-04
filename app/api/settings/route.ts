import { connection, NextResponse } from "next/server";
import { DEFAULT_SETTINGS, type StoreSettings } from "@/lib/admin";
import { getMongoSettings, saveMongoSettings } from "@/lib/mongo-store";
import { adminSecretOk } from "@/lib/mongo-auth";

// Store settings (v8.5) — one document {_id: "store"}.
// GET /api/settings — public: only the store name, contact email,
//     free-shipping threshold, support note, Stripe publishable key
//     (public by design) and the Test/Live label. No secret is ever
//     stored here — saveMongoSettings rejects anything that looks like
//     a Stripe secret key.
// PUT /api/settings — admin only, {settings}.
export async function GET() {
  await connection();
  const settings = await getMongoSettings();
  if (settings === null) {
    return NextResponse.json({ source: "seed", settings: DEFAULT_SETTINGS });
  }
  return NextResponse.json({ source: "mongodb", settings });
}

export async function PUT(req: Request) {
  await connection();
  if (!adminSecretOk(req)) {
    return NextResponse.json({ ok: false, error: "Not authorised." }, { status: 401 });
  }
  let body: { settings?: StoreSettings };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }
  if (!body.settings || typeof body.settings !== "object") {
    return NextResponse.json({ ok: false, error: "settings is required." }, { status: 400 });
  }
  try {
    const saved = await saveMongoSettings({ ...DEFAULT_SETTINGS, ...body.settings });
    return NextResponse.json({ ok: true, settings: saved });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not save settings.";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
