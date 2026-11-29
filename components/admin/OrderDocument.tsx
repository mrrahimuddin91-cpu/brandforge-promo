// BrandForge Promo — printable invoice / quotation (v7.2).
// A professional document rendered from the real order in this browser.
// No invented details: no street address, phone, tax ID or VAT — the
// store has none on file, so those lines are left out entirely. No tax
// line is shown because orders carry no tax today. The document is
// printed with the browser's Print / Save as PDF (window.print); the
// admin sidebar, top bar and toolbar are hidden by the print CSS in
// app/globals.css, and each document starts on its own printed page.

import { moneyOf, type Order } from "@/lib/admin";

export type DocumentKind = "invoice" | "quotation";

export function documentNumber(kind: DocumentKind, ref: string): string {
  return kind === "invoice" ? `INV-${ref}` : `QT-${ref}`;
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function addDays(iso: string, days: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return fmtDate(d.toISOString());
}

export default function OrderDocument({ order, kind }: { order: Order; kind: DocumentKind }) {
  const isInvoice = kind === "invoice";
  const deliveryExtra = order.deliveryExtra ?? 0;
  const amountDue = order.paymentStatus === "paid" ? 0 : order.total;
  const docNo = documentNumber(kind, order.ref);

  return (
    <article className="order-doc rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-800 shadow-sm sm:p-10">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-navy pb-5">
        <div>
          <p className="text-xl font-extrabold tracking-tight text-navy">
            BrandForge <span className="text-forge">Promo</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Custom promotional products — lanyards, wristbands, pins, stickers, apparel &amp; more.
          </p>
          <p className="mt-1 text-xs text-slate-500">sales@brandforgepromo.com · support@brandforgepromo.com</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-black uppercase tracking-wide text-navy">
            {isInvoice ? "Invoice" : "Quotation"}
          </p>
          <p className="mt-1 font-semibold tabular-nums">{docNo}</p>
          <p className="text-xs text-slate-500">Order {order.ref}</p>
        </div>
      </div>

      {/* Meta + Bill to */}
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Bill to</p>
          <p className="mt-1 font-bold text-slate-900">{order.name}</p>
          {order.company && <p>{order.company}</p>}
          <p>{order.email}</p>
        </div>
        <div className="sm:text-right">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Dates</p>
          <p className="mt-1">
            {isInvoice ? "Invoice date" : "Quotation date"}: {fmtDate(order.date)}
          </p>
          <p>Order date: {fmtDate(order.date)}</p>
          {!isInvoice && <p>Valid until: {addDays(order.date, 30)} (30 days)</p>}
          <p className="mt-2 text-xs font-bold uppercase tracking-wide text-slate-400">Status</p>
          <p className="mt-1">
            {order.status}
            {" · "}
            {order.paymentStatus === "paid" ? "Paid" : order.paymentMethod === "stripe" ? "Awaiting payment" : "Pay Later · Unpaid"}
          </p>
        </div>
      </div>

      {!isInvoice && (
        <p className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
          This is a quotation, not an invoice — no payment has been taken. Prices are held until{" "}
          {addDays(order.date, 30)}. After you approve the free digital proof, we will send a
          payment link and production starts once payment is received.
        </p>
      )}

      {/* Items */}
      <table className="mt-6 w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
            <th className="py-2 pr-3 font-semibold">Item</th>
            <th className="w-16 py-2 pr-3 text-right font-semibold">Qty</th>
            <th className="w-24 py-2 pr-3 text-right font-semibold">Unit</th>
            <th className="w-24 py-2 text-right font-semibold">Amount</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item, i) => (
            <tr key={i} className="border-b border-slate-100 align-top">
              <td className="py-3 pr-3">
                <span className="font-semibold text-slate-900">
                  {item.productName} <span className="font-normal text-slate-400">({item.sku})</span>
                </span>
                <span className="block text-xs text-slate-500">{item.configSummary}</span>
                {item.logoName && <span className="block text-xs text-slate-500">Logo: {item.logoName}</span>}
              </td>
              <td className="py-3 pr-3 text-right tabular-nums">{item.qty}</td>
              <td className="py-3 pr-3 text-right tabular-nums">{moneyOf(item.unitPrice)}</td>
              <td className="py-3 text-right font-semibold tabular-nums">{moneyOf(item.unitPrice * item.qty)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div className="ml-auto mt-4 w-full max-w-xs space-y-1.5">
        <div className="flex justify-between">
          <span className="text-slate-500">Subtotal</span>
          <span className="font-semibold tabular-nums">{moneyOf(order.subtotal)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">
            Delivery{order.deliveryLabel ? ` — ${order.deliveryLabel}` : ""}
            {order.deliveryArrives ? ` (arrives ${fmtDate(order.deliveryArrives)})` : ""}
          </span>
          <span className="font-semibold tabular-nums">{deliveryExtra === 0 ? "Free" : moneyOf(deliveryExtra)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Shipping</span>
          <span className="font-semibold tabular-nums">{order.shipping === 0 ? "Free" : moneyOf(order.shipping)}</span>
        </div>
        <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
          <span>Total</span>
          <span className="tabular-nums">{moneyOf(order.total)}</span>
        </div>
        <div className="flex justify-between text-base font-bold text-navy">
          <span>Amount due</span>
          <span className="tabular-nums">{amountDue === 0 ? "Paid in full" : moneyOf(amountDue)}</span>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-8 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-500">
        <p>
          <strong className="text-slate-700">How it works:</strong> every order includes a free digital
          proof before production (up to 5 free revisions). You pay only after approving the design.
          Production starts once payment is received. 30-day remake-or-refund on defects.
        </p>
        <p className="mt-2">
          Questions about this {isInvoice ? "invoice" : "quotation"}? Write to support@brandforgepromo.com
          and quote order {order.ref}.
        </p>
        <p className="mt-2 font-semibold text-slate-700">Thank you for choosing BrandForge Promo.</p>
      </div>
    </article>
  );
}
