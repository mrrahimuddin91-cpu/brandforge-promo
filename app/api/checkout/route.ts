import { NextResponse } from "next/server";
import Stripe from "stripe";
import { seedManagedProducts, unitPriceForManaged } from "@/lib/admin";
import { isPlausibleDeliveryOption } from "@/lib/delivery";
import { shippingFor } from "@/lib/data";

// Stripe Checkout (v5). Runs ONLY on the server (Netlify function):
// the secret key comes from process.env.STRIPE_SECRET_KEY and is never
// exposed to the browser. Prices are re-derived server-side from the
// product catalogue — client-sent unit prices are checked against the
// tier price (+ the largest possible width/attachment add-on, $0.35)
// and rejected if they do not match, so a tampered request cannot
// undercharge the store.
type CheckoutItem = {
  productSlug: string;
  qty: number;
  unitPrice: number;
  productName?: string;
};

export async function POST(req: Request) {
  const secretKey = process.env.STRIPE_SECRET_KEY ?? "";
  if (!secretKey.startsWith("sk_test_") && !secretKey.startsWith("sk_live_")) {
    return NextResponse.json(
      {
        error:
          "Stripe is not connected yet. Add STRIPE_SECRET_KEY in Netlify → Site settings → Environment variables, then redeploy.",
      },
      { status: 503 },
    );
  }

  let body: {
    items?: CheckoutItem[];
    delivery?: { label: string; days: number; extraCharge: number };
    email?: string;
    orderRef?: string;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) {
    return NextResponse.json({ error: "Your cart is empty." }, { status: 400 });
  }
  const delivery = isPlausibleDeliveryOption(body.delivery)
    ? body.delivery
    : { label: "Standard", days: 10, extraCharge: 0 };
  const email = typeof body.email === "string" ? body.email.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "A valid email address is required." }, { status: 400 });
  }

  const products = seedManagedProducts();
  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
  let productsSubtotal = 0;

  for (const item of items) {
    const product = products.find((p) => p.slug === item.productSlug);
    if (!product) {
      return NextResponse.json({ error: `Unknown product: ${item.productSlug}` }, { status: 400 });
    }
    const qty = Math.floor(Number(item.qty));
    if (!(qty >= 1) || qty > 100000) {
      return NextResponse.json({ error: `Invalid quantity for ${product.name}.` }, { status: 400 });
    }
    // Server-side price: tier price for this qty; client price must be
    // within the width/attachment add-on range ($0.00–$0.35) above it.
    const baseUnit = unitPriceForManaged(product, qty);
    const clientUnit = Number(item.unitPrice);
    if (!Number.isFinite(clientUnit) || clientUnit < baseUnit - 0.001 || clientUnit > baseUnit + 0.351) {
      return NextResponse.json(
        { error: `Price check failed for ${product.name} — please reload the product page and try again.` },
        { status: 400 },
      );
    }
    productsSubtotal += clientUnit * qty;
    lineItems.push({
      quantity: qty,
      price_data: {
        currency: "usd",
        unit_amount: Math.round(clientUnit * 100),
        product_data: {
          name: product.name,
          description: `SKU ${product.sku} — custom ${product.category.toLowerCase()} (BrandForge Promo)`,
        },
      },
    });
  }

  const shipping = shippingFor(productsSubtotal);
  if (shipping > 0) {
    lineItems.push({
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: Math.round(shipping * 100),
        product_data: { name: "Shipping — flat rate (free over $99)" },
      },
    });
  }
  if (delivery.extraCharge > 0) {
    lineItems.push({
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: Math.round(delivery.extraCharge * 100),
        product_data: {
          name: `Delivery upgrade — ${delivery.label} (arrives in ${delivery.days} days)`,
        },
      },
    });
  }

  const origin = new URL(req.url).origin;
  try {
    const stripe = new Stripe(secretKey);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: lineItems,
      customer_email: email,
      success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/checkout`,
      metadata: {
        orderRef: typeof body.orderRef === "string" ? body.orderRef : "",
        delivery: `${delivery.label} — ${delivery.days} days (+$${delivery.extraCharge.toFixed(2)})`,
      },
    });
    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Stripe could not create the checkout session.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
