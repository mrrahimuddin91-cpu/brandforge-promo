"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import { formatShortDate, money, orderByDate, shippingFor, toDateInputValue } from "@/lib/data";
import { deliveryDateFor } from "@/lib/delivery";
import { useToday } from "@/lib/useToday";
import { addOrder, updateOrder, type Order } from "@/lib/admin";

type StripeStatus = { configured: boolean; mode: "live" | "test" | "not_configured" };

/**
 * Checkout v5: guest by default, max 3 steps on one page, all-in total
 * visible from the cart step. Two payment paths:
 * - See Design, Pay Later (working, no payment now).
 * - Pay Now with Stripe (works only when STRIPE_SECRET_KEY is set in the
 *   Netlify env vars — the admin shows the status at /admin/settings).
 *   The buyer is sent to Stripe's hosted checkout; no card details ever
 *   touch this site. Delivery extra charge (admin-set, per speed) is a
 *   line in the all-in total.
 */
export default function CheckoutPage() {
  const { items, subtotal, deliveryExtra, deliveryOption, clear } = useCart();
  const today = useToday();
  const [method, setMethod] = useState<"pay-later" | "pay-now">("pay-later");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [zip, setZip] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [poRequested, setPoRequested] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [orderRef, setOrderRef] = useState("");
  const [stripeStatus, setStripeStatus] = useState<StripeStatus | null>(null);
  const [stripeError, setStripeError] = useState("");
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    fetch("/api/stripe-status")
      .then((r) => r.json())
      .then((s) => setStripeStatus(s as StripeStatus))
      .catch(() => setStripeStatus({ configured: false, mode: "not_configured" }));
  }, []);

  const stripeReady = stripeStatus?.configured === true;
  const shipping = shippingFor(subtotal);
  const total = subtotal + deliveryExtra + shipping;
  const event = eventDate ? new Date(`${eventDate}T12:00:00`) : null;
  const orderBy = event ? orderByDate(event) : null;
  const deliveryArrives =
    deliveryOption && today
      ? deliveryDateFor(
          { id: deliveryOption.id, label: deliveryOption.label, days: deliveryOption.days, extraCharge: deliveryOption.extraCharge, active: true, isDefault: false },
          today,
        )
      : null;

  function buildOrder(ref: string, payMethod: "pay-later" | "stripe"): Order {
    const orderDate = new Date();
    const arrives = deliveryOption
      ? deliveryDateFor(
          { id: deliveryOption.id, label: deliveryOption.label, days: deliveryOption.days, extraCharge: deliveryOption.extraCharge, active: true, isDefault: false },
          orderDate,
        )
      : null;
    return {
      ref,
      date: orderDate.toISOString(),
      name,
      email,
      company,
      items: items.map((i) => ({
        productSlug: i.productSlug,
        productName: i.productName,
        sku: i.sku,
        configSummary: i.configSummary,
        unitPrice: i.unitPrice,
        qty: i.qty,
        logoName: i.logoName,
        deliveryOptionId: i.deliveryOptionId,
        deliveryLabel: i.deliveryLabel,
        deliveryDays: i.deliveryDays,
        deliveryExtra: i.deliveryExtra,
      })),
      subtotal,
      shipping,
      total,
      status: payMethod === "stripe" ? "Awaiting payment" : "New",
      revisionsUsed: 0,
      deliveryDate: eventDate || undefined,
      poRequested: poRequested || undefined,
      deliveryOptionId: deliveryOption?.id,
      deliveryLabel: deliveryOption?.label,
      deliveryDays: deliveryOption?.days,
      deliveryExtra,
      deliveryArrives: arrives ? arrives.toISOString() : undefined,
      paymentMethod: payMethod,
      paymentStatus: payMethod === "stripe" ? "pending" : "unpaid",
    };
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStripeError("");
    const ref = `BF-${Math.floor(100000 + Math.random() * 900000)}`;

    if (method === "pay-now") {
      if (!stripeReady) {
        setStripeError("Stripe is not connected yet — add your key in Admin → Settings → Payments, then try again. Pay Later still works.");
        return;
      }
      setPaying(true);
      // Save the order first as "Awaiting payment" so the admin has a
      // record even if the buyer abandons Stripe Checkout.
      const order = buildOrder(ref, "stripe");
      addOrder(order);
      try {
        const res = await fetch("/api/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: items.map((i) => ({
              productSlug: i.productSlug,
              qty: i.qty,
              unitPrice: i.unitPrice,
              productName: i.productName,
            })),
            delivery: deliveryOption
              ? { label: deliveryOption.label, days: deliveryOption.days, extraCharge: deliveryExtra }
              : { label: "Standard", days: 10, extraCharge: 0 },
            email,
            orderRef: ref,
          }),
        });
        const data = (await res.json()) as { url?: string; sessionId?: string; error?: string };
        if (!res.ok || !data.url) {
          setStripeError(data.error ?? "Stripe could not start checkout. Your order is saved as “Awaiting payment” — try again or use See Design, Pay Later.");
          setPaying(false);
          return;
        }
        if (data.sessionId) updateOrder(ref, { stripeSessionId: data.sessionId });
        clear();
        window.location.href = data.url;
      } catch {
        setStripeError("Could not reach the payment server. Your order is saved as “Awaiting payment” — try again or use See Design, Pay Later.");
        setPaying(false);
      }
      return;
    }

    // See Design, Pay Later — the working flow, no payment taken.
    const order = buildOrder(ref, "pay-later");
    addOrder(order);
    setOrderRef(ref);
    setSubmitted(true);
    clear();
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="text-5xl">✓</p>
        <h1 className="mt-4 text-3xl font-black text-navy">Proof request received</h1>
        <p className="mt-3 text-lg text-slate-600">
          Thank you, {name || "there"}. Your order <strong>{orderRef}</strong> is in.
          No payment was taken.
        </p>
        <p className="mt-3 text-slate-600">
          Our art team will email a free digital proof to <strong>{email}</strong> within
          2–4 business hours. Reply to that email to request changes or approve it —
          you will get a payment link only after you approve the design.
        </p>
        {deliveryOption && (
          <p className="mt-3 text-slate-600">
            Delivery: <strong>{deliveryOption.label}</strong> — {deliveryOption.days} days
            {deliveryArrives && <> (arrives <strong>{formatShortDate(deliveryArrives)}</strong>)</>}
            {deliveryExtra > 0 && <> · +{money(deliveryExtra)}</>}.
          </p>
        )}
        {event && (
          <p className="mt-3 text-slate-600">
            Your in-hands date is <strong>{formatShortDate(event)}</strong>
            {orderBy && (
              <> — order by <strong>{formatShortDate(orderBy)}</strong> was the safe standard date (estimate)</>
            )}. Production starts only after you approve the proof.
          </p>
        )}
        {poRequested && (
          <p className="mt-3 text-slate-600">
            You asked for Net 30 / pay by PO — we will send an invoice with your
            proof, for approval by your finance team.
          </p>
        )}
        <p className="mt-3 text-sm text-slate-500">
          No account was created. After your order, you can save your artwork
          and reorder in one click — we will offer that with your proof email.
        </p>
        <Link href="/lanyards" className="mt-8 inline-block rounded-lg bg-forge px-6 py-3 font-bold text-white">
          Continue shopping →
        </Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-3xl font-black text-navy">Checkout</h1>
        <p className="mt-3 text-slate-600">Your cart is empty — add a product first.</p>
        <Link href="/lanyards" className="mt-6 inline-block rounded-lg bg-forge px-6 py-3 font-bold text-white">
          Shop Lanyards →
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-black text-navy">Checkout</h1>
      <p className="mt-2 text-slate-600">
        Guest checkout — <strong>no account needed</strong>. With{" "}
        <strong>See Design, Pay Later</strong> you pay nothing now.
      </p>

      {/* Step indicator */}
      <ol className="mt-6 flex flex-wrap gap-2">
        {["1. Cart review", "2. Shipping & delivery date", "3. Payment"].map((s) => (
          <li key={s} className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-bold text-slate-700">
            {s}
          </li>
        ))}
      </ol>

      <div className="mt-8 grid gap-8 lg:grid-cols-5">
        <form onSubmit={submit} className="space-y-8 lg:col-span-3">
          {/* Step 1 — cart review */}
          <section className="rounded-xl border border-slate-200 p-5">
            <h2 className="text-lg font-black text-navy">Step 1 — Review your order</h2>
            <div className="mt-3 space-y-3">
              {items.map((item) => (
                <div key={item.id} className="text-sm">
                  <p className="font-bold">{item.qty} × {item.productName}</p>
                  <p className="text-slate-600">{item.configSummary}</p>
                  <p className="text-xs font-semibold text-green-700">Free proof before production</p>
                </div>
              ))}
            </div>
            {deliveryOption && (
              <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                Delivery: <strong>{deliveryOption.label}</strong> — {deliveryOption.days} days
                {deliveryArrives && <> · arrives <strong>{formatShortDate(deliveryArrives)}</strong></>}
                {deliveryExtra > 0 && <> · +{money(deliveryExtra)}</>}
              </p>
            )}
            <Link href="/cart" className="mt-3 inline-block text-sm font-bold text-forge underline">
              Edit quantities in cart →
            </Link>
          </section>

          {/* Step 2 — shipping + delivery date */}
          <section className="rounded-xl border border-slate-200 p-5">
            <h2 className="text-lg font-black text-navy">Step 2 — Shipping &amp; delivery date</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className="font-bold text-navy">Full name *</label>
                <input id="name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Your name" />
              </div>
              <div>
                <label htmlFor="email" className="font-bold text-navy">Email *</label>
                <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="you@company.com" />
              </div>
              <div>
                <label htmlFor="company" className="font-bold text-navy">Company / organisation</label>
                <input id="company" autoComplete="organization" value={company} onChange={(e) => setCompany(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Optional" />
              </div>
              <div>
                <label htmlFor="street" className="font-bold text-navy">Street address *</label>
                <input id="street" required autoComplete="street-address" value={street} onChange={(e) => setStreet(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="123 Main St" />
              </div>
              <div>
                <label htmlFor="city" className="font-bold text-navy">City *</label>
                <input id="city" required autoComplete="address-level2" value={city} onChange={(e) => setCity(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="City" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="state" className="font-bold text-navy">State *</label>
                  <input id="state" required autoComplete="address-level1" value={state} onChange={(e) => setState(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="TX" />
                </div>
                <div>
                  <label htmlFor="zip" className="font-bold text-navy">ZIP *</label>
                  <input id="zip" required inputMode="numeric" autoComplete="postal-code" value={zip} onChange={(e) => setZip(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="77477" />
                </div>
              </div>
            </div>
            <div className="mt-4">
              <label htmlFor="event-date" className="font-bold text-navy">When do you need it in hand? (event date)</label>
              <input
                id="event-date"
                type="date"
                min={today ? toDateInputValue(today) : undefined}
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="mt-1 block h-11 w-full rounded-lg border border-slate-300 px-3 font-semibold sm:w-64"
              />
              {event && orderBy && (
                <p className="mt-2 text-sm text-slate-600">
                  In-hands date <strong>{formatShortDate(event)}</strong> — order by{" "}
                  <strong>{formatShortDate(orderBy)}</strong> was the safe standard date (estimate).
                  Production is 1–4 business days after you approve your proof, plus shipping.
                </p>
              )}
              {!event && (
                <p className="mt-2 text-sm text-slate-600">
                  No date yet? Standard production is 1–4 business days after proof approval, plus shipping.
                </p>
              )}
            </div>
            <label className="mt-4 flex cursor-pointer gap-3 rounded-lg border border-slate-200 p-3">
              <input type="checkbox" checked={poRequested} onChange={(e) => setPoRequested(e.target.checked)} className="mt-1" />
              <span className="text-sm">
                <strong>I&apos;m a business / school / government buyer — request Net 30 / pay by PO</strong>
                <span className="block text-slate-600">
                  We will send an invoice with your proof instead of a card payment link. Approved accounts only.
                </span>
              </span>
            </label>
          </section>

          {/* Step 3 — payment */}
          <section className="rounded-xl border border-slate-200 p-5">
            <h2 className="text-lg font-black text-navy">Step 3 — Payment</h2>
            <fieldset className="mt-4 space-y-3">
              <legend className="sr-only">Payment method</legend>
              <label className={`flex cursor-pointer gap-3 rounded-lg border p-3 ${method === "pay-later" ? "border-navy bg-slate-50" : "border-slate-200"}`}>
                <input type="radio" name="method" checked={method === "pay-later"} onChange={() => setMethod("pay-later")} />
                <span>
                  <strong>See Design, Pay Later — recommended</strong>
                  <span className="block text-sm text-slate-600">Free proof first. No payment taken now. Pay after you approve the design.</span>
                </span>
              </label>
              <label className={`flex gap-3 rounded-lg border p-3 ${stripeReady ? "cursor-pointer" : "cursor-not-allowed opacity-60"} ${method === "pay-now" ? "border-navy bg-slate-50" : "border-slate-200"}`}>
                <input type="radio" name="method" checked={method === "pay-now"} disabled={!stripeReady} onChange={() => setMethod("pay-now")} />
                <span>
                  <strong>Pay Now with Stripe {stripeStatus && stripeStatus.mode === "live" ? "(Live)" : stripeStatus?.mode === "test" ? "(Test mode)" : ""}</strong>
                  <span className="block text-sm text-slate-600">
                    {stripeReady
                      ? `Pay ${money(total)} now by card, Apple Pay or Google Pay on Stripe's secure checkout. Your free proof still comes first — production starts only after you approve it.`
                      : "Stripe is not connected yet — add your key in Admin → Settings → Payments. Pay Later still works."}
                  </span>
                </span>
              </label>
            </fieldset>
            {stripeError && (
              <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700">{stripeError}</p>
            )}
            <p className="mt-3 text-sm text-slate-600">
              Card payments run on Stripe&rsquo;s hosted checkout — Visa · Mastercard · Amex · Apple Pay · Google Pay.
              We never ask for card details on this page.
            </p>
            <button
              type="submit"
              disabled={paying}
              className="mt-4 w-full rounded-lg bg-forge px-4 py-3 font-bold text-white hover:bg-orange-600 disabled:opacity-60"
            >
              {paying
                ? "Starting secure Stripe checkout…"
                : method === "pay-now"
                  ? `Pay ${money(total)} Now with Stripe →`
                  : "Submit Order — Get My Free Proof →"}
            </button>
            <p className="mt-3 text-center text-xs text-slate-600">
              🔒 Secure checkout · SSL · Delivery guarantee · 30-day remake-or-refund ·{" "}
              <a href="mailto:support@brandforgepromo.com" className="font-bold underline">support@brandforgepromo.com</a>
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Pay Later orders are saved in this browser and appear in the store admin (Orders) on this device — view
              them at /admin. The art team emails your free proof by hand; automatic email is not connected yet.
            </p>
          </section>
        </form>

        {/* Order summary — all-in total visible from the start. */}
        <div className="lg:col-span-2">
          <div className="rounded-xl border border-slate-200 p-5 lg:sticky lg:top-24">
            <h2 className="font-black text-navy">Order summary</h2>
            <div className="mt-3 space-y-3">
              {items.map((item) => (
                <div key={item.id} className="flex justify-between gap-3 text-sm">
                  <span>{item.qty} × {item.productName}<br /><span className="text-slate-500">{item.configSummary}</span></span>
                  <span className="font-bold">{money(item.unitPrice * item.qty)}</span>
                </div>
              ))}
              <div className="flex justify-between border-t border-slate-200 pt-3 text-sm"><span>Subtotal</span><span className="font-bold">{money(subtotal)}</span></div>
              <div className="flex justify-between text-sm"><span>Artwork &amp; setup</span><span className="font-bold">$0.00 — included</span></div>
              {deliveryOption && (
                <div className="flex justify-between text-sm">
                  <span>Delivery — {deliveryOption.label} ({deliveryOption.days} days{deliveryArrives ? `, arrives ${formatShortDate(deliveryArrives)}` : ""})</span>
                  <span className="font-bold">{deliveryExtra === 0 ? "Free" : money(deliveryExtra)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm"><span>Shipping</span><span className="font-bold">{shipping === 0 ? "Free" : money(shipping)}</span></div>
              <div className="flex justify-between text-sm"><span>Tax</span><span className="font-bold">Calculated at checkout</span></div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-black text-navy">
                <span>All-in total</span><span>{money(total)}</span>
              </div>
              <div className="flex justify-between text-lg font-black text-navy">
                <span>Total due now</span><span>{method === "pay-later" ? "$0.00" : money(total)}</span>
              </div>
              {method === "pay-later" && (
                <p className="text-sm text-slate-600">Total {money(total)} is due only after you approve your proof.</p>
              )}
              {event && (
                <p className="rounded-lg bg-green-50 p-3 text-sm text-green-900">
                  In-hands date: <strong>{formatShortDate(event)}</strong>
                </p>
              )}
              <p className="text-xs text-slate-600">
                Free proof before production · Delivery guarantee · 30-day
                remake-or-refund. Questions?{" "}
                <a href="mailto:support@brandforgepromo.com" className="font-bold underline">support@brandforgepromo.com</a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
