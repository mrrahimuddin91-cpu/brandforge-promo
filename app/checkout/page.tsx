"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import { money } from "@/lib/data";
import { addOrder, type Order } from "@/lib/admin";

export default function CheckoutPage() {
  const { items, subtotal, clear } = useCart();
  const [method, setMethod] = useState<"pay-later" | "pay-now">("pay-later");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [orderRef, setOrderRef] = useState("");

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

  const shipping = subtotal >= 99 ? 0 : 9.99;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (method === "pay-now") return; // Stripe not connected yet
    const ref = `BF-${Math.floor(100000 + Math.random() * 900000)}`;
    const shipping = subtotal >= 99 ? 0 : 9.99;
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
      total: subtotal + shipping,
      status: "New",
      revisionsUsed: 0,
    };
    // v2: saved in this browser (localStorage) — the admin reads it from here.
    addOrder(order);
    setOrderRef(ref);
    setSubmitted(true);
    clear();
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-black text-navy">Checkout</h1>
      <p className="mt-2 text-slate-600">
        Choose how you want to pay. With <strong>See Design, Pay Later</strong> you pay nothing now.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="name" className="font-bold text-navy">Full name *</label>
            <input id="name" required value={name} onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Your name" />
          </div>
          <div>
            <label htmlFor="email" className="font-bold text-navy">Email *</label>
            <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="you@company.com" />
          </div>
          <div>
            <label htmlFor="company" className="font-bold text-navy">Company / organisation</label>
            <input id="company" value={company} onChange={(e) => setCompany(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Optional" />
          </div>

          <fieldset className="space-y-3 rounded-xl border border-slate-200 p-4">
            <legend className="font-bold text-navy">Payment method</legend>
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

          <button type="submit" className="w-full rounded-lg bg-forge px-4 py-3 font-bold text-white hover:bg-orange-600">
            Submit Order — Get My Free Proof →
          </button>
          <p className="text-xs text-slate-500">
            No payment is processed in v2. Your order is saved in this browser and
            appears in the store admin (Orders) on this device — view it at /admin.
            The art team emails your free proof in v2 by hand; automatic email is not connected yet.
          </p>
        </form>

        <div>
          <h2 className="font-black text-navy">Order summary</h2>
          <div className="mt-3 space-y-3 rounded-xl border border-slate-200 p-4">
            {items.map((item) => (
              <div key={item.id} className="flex justify-between gap-3 text-sm">
                <span>{item.qty} × {item.productName}<br /><span className="text-slate-500">{item.configSummary}</span></span>
                <span className="font-bold">{money(item.unitPrice * item.qty)}</span>
              </div>
            ))}
            <div className="flex justify-between border-t border-slate-200 pt-3 text-sm"><span>Subtotal</span><span className="font-bold">{money(subtotal)}</span></div>
            <div className="flex justify-between text-sm"><span>Shipping</span><span className="font-bold">{shipping === 0 ? "Free" : money(shipping)}</span></div>
            <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-black text-navy">
              <span>Total due now</span><span>{method === "pay-later" ? "$0.00" : money(subtotal + shipping)}</span>
            </div>
            {method === "pay-later" && (
              <p className="text-sm text-slate-600">Total {money(subtotal + shipping)} is due only after you approve your proof.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
