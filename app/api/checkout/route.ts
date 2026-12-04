import { NextResponse } from "next/server";
import Stripe from "stripe";
import { unitPriceForManaged } from "@/lib/admin";
import { getCatalogueProducts } from "@/lib/mongo-products";
import { getMongoConfigOptions } from "@/lib/mongo-store";
import { isPlausibleDeliveryOption } from "@/lib/delivery";
import { seedConfigOptions } from "@/lib/options";
import { shippingFor } from "@/lib/data";

// Stripe Checkout (v5). Runs ONLY on the server (Netlify function):
// the secret key comes from process.env.STRIPE_SECRET_KEY and is never
// exposed to the browser. Prices are re-derived server-side from the
// product catalogue — client-sent unit prices are checked against the
// tier price (+ the largest possible width/attachment add-on, computed
// from the seeded options store in v6 so an admin-added pricier option
// is not rejected) and rejected if they do not match, so a tampered
// request cannot undercharge the store.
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
    /** True when this checkout comes from a /pay/<ref> payment link (v6.3). */
    payLink?: boolean;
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

  // v8.4: server price lookup is MongoDB-first (getCatalogueProducts
  // falls back to the seeded catalogue when MongoDB is unconfigured,
  // unreachable or empty), so a product that exists only in MongoDB
  // is priceable here too — previously it was rejected as unknown.
  const products = await getCatalogueProducts();
  // v8.5: the server cannot read the browser's admin options store, so
  // the cap uses the MongoDB configurator options when they exist (the
  // admin writes them there), falling back to the seeded options — an
  // admin-added option with a bigger add-on is honoured up to its
  // MongoDB maximum; anything above that cap still fails the check.
  // With the seeded values the cap is $0.35.
  const mongoOptions = await getMongoConfigOptions();
  const seededOptions = seedConfigOptions();
  const effectiveOptions = mongoOptions && mongoOptions.length > 0 ? mongoOptions : seededOptions;
  const maxAddOn =
    Math.max(0, ...effectiveOptions.filter((o) => o.group === "widths").map((o) => o.add)) +
    Math.max(0, ...effectiveOptions.filter((o) => o.group === "attachments").map((o) => o.add));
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
    if (qty < product.minQty) {
      return NextResponse.json(
        { error: `Minimum order for ${product.name} is ${product.minQty}.` },
        { status: 400 },
      );
    }
    // Server-side price: tier price for this qty, re-derived from the
    // catalogue — the client-sent unit price is NOT trusted. It may only
    // add a width/attachment add-on on top of the tier price ($0.00–
    // $maxAddOn); anything outside that range is a tampered request.
    const baseUnit = unitPriceForManaged(product, qty);
    const clientUnit = Number(item.unitPrice);
    if (!Number.isFinite(clientUnit) || clientUnit < baseUnit - 0.001 || clientUnit > baseUnit + maxAddOn + 0.001) {
      return NextResponse.json(
        { error: `Price check failed for ${product.name} — please reload the product page and try again.` },
        { status: 400 },
      );
    }
    const unitPrice = baseUnit + Math.min(Math.max(clientUnit - baseUnit, 0), maxAddOn);
    productsSubtotal += unitPrice * qty;
    lineItems.push({
      quantity: qty,
      price_data: {
        currency: "usd",
        unit_amount: Math.round(unitPrice * 100),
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
        payLink: body.payLink ? "true" : "false",
        delivery: `${delivery.label} — ${delivery.days} days (+$${delivery.extraCharge.toFixed(2)})`,
      },
    });
    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Stripe could not create the checkout session.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
