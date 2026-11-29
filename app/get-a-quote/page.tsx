"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toDateInputValue } from "@/lib/data";
import { useToday } from "@/lib/useToday";

function QuoteForm() {
  const params = useSearchParams();
  const today = useToday();
  const prefillUse = params.get("use") ?? "";
  const prefillProduct = params.get("product") ?? "";
  const prefillQty = params.get("qty") ?? "";
  const prefillEventDate = params.get("eventDate") ?? "";
  const prefillDetails = params.get("details") ?? "";
  const [sent, setSent] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [product, setProduct] = useState(prefillProduct || "Lanyards");
  const [qty, setQty] = useState(prefillQty);
  const [eventDate, setEventDate] = useState(prefillEventDate);
  const [poRequested, setPoRequested] = useState(false);
  const [details, setDetails] = useState(
    prefillDetails || (prefillUse ? `Use case: ${prefillUse}\n` : ""),
  );

  if (sent) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-3xl font-black text-navy">Quote request received</h1>
        <p className="mt-3 text-slate-600">
          Thank you, {name || "there"}. We will email a quote for {product}
          {qty ? ` (${qty} pieces)` : ""} to {email} within one business day.
          {poRequested && " Your Net 30 / PO request is noted — the quote will come with invoice terms."}
          {" "}(In this version the request is shown here only — it is not sent to a server yet.)
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-black text-navy">Get a Free Quote</h1>
      <p className="mt-3 text-slate-600">
        Large run, custom size, tight deadline, or a product that is not live yet? Tell us what you need —
        quotes are free, written, and answered within one business day.
      </p>
      <form className="mt-8 space-y-4" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
        <div>
          <label htmlFor="name" className="font-bold text-navy">Name *</label>
          <input id="name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
        </div>
        <div>
          <label htmlFor="email" className="font-bold text-navy">Email *</label>
          <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
        </div>
        <div>
          <label htmlFor="product" className="font-bold text-navy">Product *</label>
          <select id="product" value={product} onChange={(e) => setProduct(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
            {["Lanyards", "Corporate Gifts", "Pins", "Drinkware", "Bags", "Flags & Banners", "Lanyard & Card", "Apparel", "Electronics", "Notebooks", "Towels", "Wristbands", "Stationery", "Something else"].map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="qty" className="font-bold text-navy">Quantity</label>
            <input id="qty" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="e.g. 500" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </div>
          <div>
            <label htmlFor="event-date" className="font-bold text-navy">Need it by (event date)</label>
            <input id="event-date" type="date" min={today ? toDateInputValue(today) : undefined} value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </div>
        </div>
        <div>
          <label htmlFor="details" className="font-bold text-navy">Details</label>
          <textarea id="details" rows={5} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Event date, colours, artwork, delivery address…" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
        </div>
        <label className="flex cursor-pointer gap-3 rounded-lg border border-slate-200 p-3">
          <input type="checkbox" checked={poRequested} onChange={(e) => setPoRequested(e.target.checked)} className="mt-1" />
          <span className="text-sm">
            <strong>Business / school / government buyer — request Net 30 / pay by PO</strong>
            <span className="block text-slate-600">
              We will quote with invoice terms for approved accounts.
            </span>
          </span>
        </label>
        <button type="submit" className="cursor-pointer rounded-lg bg-forge px-6 py-3 font-bold text-white hover:bg-orange-600">Request My Free Quote</button>
        <p className="text-xs text-slate-500">
          Demo form in this version — no request is sent to a server yet. Free proof and free artwork help are included with every quote.
        </p>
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
