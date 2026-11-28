import { NextResponse } from "next/server";
import Stripe from "stripe";

// One-time key test (v5). The admin pastes a secret key here ONCE to check
// it works; the key is used for a single Stripe call in this request and
// is NEVER written to localStorage, a file, the repo or any log.
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { secretKey?: unknown };
    const key = typeof body.secretKey === "string" ? body.secretKey.trim() : "";
    if (!key.startsWith("sk_test_") && !key.startsWith("sk_live_")) {
      return NextResponse.json(
        { ok: false, error: "That does not look like a Stripe secret key — it should start with sk_test_ or sk_live_." },
        { status: 400 },
      );
    }
    const stripe = new Stripe(key);
    // A cheap read-only call that proves the key is valid.
    await stripe.balance.retrieve();
    return NextResponse.json({
      ok: true,
      mode: key.startsWith("sk_live_") ? "live" : "test",
      message: "Key works. Remember: this test did NOT save the key anywhere.",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Stripe rejected the key.";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
