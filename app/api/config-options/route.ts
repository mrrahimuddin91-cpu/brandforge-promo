import { connection, NextResponse } from "next/server";
import {
  getMongoConfigOptions,
  saveMongoConfigOptions,
} from "@/lib/mongo-store";
import { seedConfigOptions, type ConfigOption } from "@/lib/options";
import { adminSecretOk } from "@/lib/mongo-auth";

// Configurator options (v8.5) — MongoDB-first, seeded options as fallback.
// GET /api/config-options — public: the configurator needs them.
// PUT /api/config-options — admin only, {options}: validated with
//     validateConfigOptions (at least one active option per group).
export async function GET() {
  await connection();
  const options = await getMongoConfigOptions();
  if (options === null || options.length === 0) {
    return NextResponse.json({ source: "seed", options: seedConfigOptions() });
  }
  return NextResponse.json({ source: "mongodb", options });
}

export async function PUT(req: Request) {
  await connection();
  if (!adminSecretOk(req)) {
    return NextResponse.json({ ok: false, error: "Not authorised." }, { status: 401 });
  }
  let body: { options?: ConfigOption[] };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }
  if (!Array.isArray(body.options)) {
    return NextResponse.json({ ok: false, error: "options must be a list." }, { status: 400 });
  }
  try {
    const saved = await saveMongoConfigOptions(body.options);
    return NextResponse.json({ ok: true, options: saved });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not save configurator options.";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
