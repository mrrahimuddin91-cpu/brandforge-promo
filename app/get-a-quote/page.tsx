"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";

function QuoteForm() {
  const params = useSearchParams();
  const prefillUse = params.get("use") ?? "";
  const prefillProduct = params.get("product") ?? "";
  const [sent, setSent] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [product, setProduct] = useState(prefillProduct || "Lanyards");
  const [qty, setQty] = useState("");
  const [details, setDetails] = useState(prefillUse ? `Use case: ${prefillUse}\n` : "");

  if (sent) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-3xl font-black text-navy">Quote request received</h1>
        <p className="mt-3 text-slate-600">
          Thank you, {name || "there"}. We will email a quote for {product} to {email} within
          one business day. (In this version the request is shown here only — it is not sent to a server yet.)
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-black text-navy">Get a Free Quote</h1>
      <p className="mt-3 text-slate-600">
        Large run, custom size, tight deadline, or a product that is not live yet? Tell us what you need —
        quotes are free and valid in writing by email.
      </p>
      <form className="mt-8 space-y-4" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
        <div>
          <label htmlFor="name" className="font-bold text-navy">Name *</label>
          <input id="name" required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
        </div>
        <div>
          <label htmlFor="email" className="font-bold text-navy">Email *</label>
          <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
        </div>
        <div>
          <label htmlFor="product" className="font-bold text-navy">Product *</label>
          <select id="product" value={product} onChange={(e) => setProduct(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
            {["Lanyards", "Wristbands", "Lapel Pins", "Stickers", "Apparel", "Drinkware", "Can Coolers", "Corporate Gifts", "Something else"].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="qty" className="font-bold text-navy">Quantity</label>
          <input id="qty" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="e.g. 500" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
        </div>
        <div>
          <label htmlFor="details" className="font-bold text-navy">Details</label>
          <textarea id="details" rows={5} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Event date, colours, artwork, delivery address…" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
        </div>
        <button type="submit" className="rounded-lg bg-forge px-6 py-3 font-bold text-white hover:bg-orange-600">Request My Free Quote</button>
        <p className="text-xs text-slate-500">Demo form in v1 — no request is sent to a server yet.</p>
      </form>
    </div>
  );
}

export default function GetAQuotePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-2xl px-4 py-12">Loading…</div>}>
      <QuoteForm />
    </Suspense>
  );
}
