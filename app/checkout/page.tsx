"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import { formatShortDate, money, orderByDate, shippingFor, toDateInputValue } from "@/lib/data";
import { useToday } from "@/lib/useToday";
import { addOrder, type Order } from "@/lib/admin";

/**
 * Checkout v4 (research §3, §8): guest by default, max 3 steps on one page,
 * all-in total visible from the cart step — never first at payment.
 * 7 fields for a domestic order: name, email, company, street, city, state, ZIP.
 * Stripe Pay Now stays disabled (no backend); See Design, Pay Later is the
 * working flow, with a Net 30 / PO request for business buyers.
 */
export default function CheckoutPage() {
  const { items, subtotal, clear } = useCart();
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

  const shipping = shippingFor(subtotal);
  const total = subtotal + shipping;
  const event = eventDate ? new Date(`${eventDate}T12:00:00`) : null;
  const orderBy = event ? orderByDate(event) : null;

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

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (method === "pay-now") return; // Stripe not connected yet
    const ref = `BF-${Math.floor(100000 + Math.random() * 900000)}`;
    const order: Order = {
      ref,
      date: new Date().toISOString(),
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
      })),
      subtotal,
      shipping,
      total,
      status: "New",
      revisionsUsed: 0,
      deliveryDate: eventDate || undefined,
      poRequested: poRequested || undefined,
    };
    // v2/v3: saved in this browser (localStorage) — the admin reads it from here.
    addOrder(order);
    setOrderRef(ref);
    setSubmitted(true);
    clear();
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
              <label className="flex cursor-not-allowed gap-3 rounded-lg border border-slate-200 p-3 opacity-60">
                <input type="radio" name="method" checked={method === "pay-now"} disabled />
                <span>
                  <strong>Pay Now (Stripe) — coming soon</strong>
                  <span className="block text-sm text-slate-600">
                    Card payments are not connected yet. Please use See Design, Pay Later for now.
                    We never ask for card details on this page.
                  </span>
                </span>
              </label>
            </fieldset>
            <p className="mt-3 text-sm text-slate-600">
              When card payments launch: Visa · Mastercard · Amex · PayPal · Apple Pay.
            </p>
            <button type="submit" className="mt-4 w-full rounded-lg bg-forge px-4 py-3 font-bold text-white hover:bg-orange-600">
              Submit Order — Get My Free Proof →
            </button>
            <p className="mt-3 text-center text-xs text-slate-600">
              🔒 Secure checkout · SSL · Delivery guarantee · 30-day remake-or-refund ·{" "}
              <a href="mailto:support@brandforgepromo.com" className="font-bold underline">support@brandforgepromo.com</a>
            </p>
            <p className="mt-2 text-xs text-slate-500">
              No payment is processed in this version. Your order is saved in this browser and
              appears in the store admin (Orders) on this device — view it at /admin.
              The art team emails your free proof by hand; automatic email is not connected yet.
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
