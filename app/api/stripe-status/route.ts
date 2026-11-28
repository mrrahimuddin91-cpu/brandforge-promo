import { connection, NextResponse } from "next/server";

// Stripe connection status for the admin (v5). Returns ONLY whether a
// secret key is present and whether it is a test or live key — the key
// itself is NEVER returned, logged or sent to the browser.
function stripeMode(): { configured: boolean; mode: "live" | "test" | "not_configured" } {
  const key = process.env.STRIPE_SECRET_KEY ?? "";
  if (key.startsWith("sk_live_")) return { configured: true, mode: "live" };
  if (key.startsWith("sk_test_")) return { configured: true, mode: "test" };
  return { configured: false, mode: "not_configured" };
}

export async function GET() {
  await connection(); // request-time: env var may change after deploy
  return NextResponse.json(stripeMode());
}
