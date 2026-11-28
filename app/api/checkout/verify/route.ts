import { connection, NextResponse } from "next/server";
import Stripe from "stripe";

// Verify a Stripe Checkout Session after redirect (v5). Returns only
// the payment status and amount — never the secret key.
export async function GET(req: Request) {
  await connection(); // request-time: verify a live session, never cached
  const secretKey = process.env.STRIPE_SECRET_KEY ?? "";
  if (!secretKey.startsWith("sk_test_") && !secretKey.startsWith("sk_live_")) {
    return NextResponse.json({ error: "Stripe is not connected." }, { status: 503 });
  }
  const sessionId = new URL(req.url).searchParams.get("session_id") ?? "";
  if (!sessionId.startsWith("cs_")) {
    return NextResponse.json({ error: "Missing checkout session." }, { status: 400 });
  }
  try {
    const stripe = new Stripe(secretKey);
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    return NextResponse.json({
      paid: session.payment_status === "paid",
      paymentStatus: session.payment_status,
      amountTotal: session.amount_total != null ? session.amount_total / 100 : null,
      currency: session.currency ?? "usd",
      customerEmail: session.customer_details?.email ?? session.customer_email ?? null,
      orderRef: session.metadata?.orderRef ?? null,
      sessionId: session.id,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not verify the payment.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
