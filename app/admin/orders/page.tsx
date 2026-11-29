"use client";

import { useState } from "react";
import {
  ORDER_STATUSES,
  clearSampleOrders,
  loadOrders,
  moneyOf,
  ordersAreSamples,
  updateOrder,
  updateOrderStatus,
  type Order,
  type OrderStatus,
} from "@/lib/admin";
import { buildPayLink } from "@/lib/payLink";
import { deliveryDateFor, loadDeliveryOptions } from "@/lib/delivery";

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>(() => loadOrders());
  const [samples, setSamples] = useState(() => ordersAreSamples());
  const [selectedRef, setSelectedRef] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState<string | null>(null);

  function refresh() {
    setOrders(loadOrders());
    setSamples(ordersAreSamples());
  }

  const selected = orders.find((o) => o.ref === selectedRef) ?? null;
  const selectedPayLink = selected ? buildPayLink(selected) : "";

  /** True when this order still needs paying (v6.3 payment link). */
  function isUnpaid(o: Order): boolean {
    return o.paymentStatus !== "paid";
  }

  async function copyPayLink(order: Order) {
    const link = buildPayLink(order);
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // Clipboard may be blocked — fall back to selecting the field.
      const el = document.getElementById("pay-link-field") as HTMLInputElement | null;
      el?.focus();
      el?.select();
      return;
    }
    setCopiedRef(order.ref);
    window.setTimeout(() => setCopiedRef((r) => (r === order.ref ? null : r)), 2500);
  }

  /** Mark a Pay Later order paid by hand (v6.3): use when Stripe shows
   * the payment but this browser never saw the success page — e.g. the
   * customer paid on another device. */
  function markPaidManually(order: Order) {
    updateOrder(order.ref, { paymentStatus: "paid", paymentNote: "Marked paid manually" });
    refresh();
  }

  function changeStatus(ref: string, status: OrderStatus) {
    updateOrderStatus(ref, status);
    refresh();
  }

  /** Change the delivery option on an order (v5): recomputes the arrival
   * date from the order date + days, the extra charge, and the total. */
  function changeDelivery(order: Order, optionId: string) {
    const option = loadDeliveryOptions().find((o) => o.id === optionId);
    if (!option) return;
    const arrives = deliveryDateFor(option, new Date(order.date));
    updateOrder(order.ref, {
      deliveryOptionId: option.id,
      deliveryLabel: option.label,
      deliveryDays: option.days,
      deliveryExtra: option.extraCharge,
      deliveryArrives: arrives.toISOString(),
      total: order.subtotal + order.shipping + option.extraCharge,
    });
    refresh();
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-navy">Orders</h1>
          <p className="mt-1 text-slate-600">
            Orders are saved in this browser in v1 — real server storage comes with the Medusa backend.
          </p>
        </div>
        {samples && orders.length > 0 && (
          <button
            type="button"
            onClick={() => {
              clearSampleOrders();
              refresh();
            }}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-navy hover:border-navy"
          >
            Clear sample orders
          </button>
        )}
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[1020px] text-left text-sm">
          <thead>
            <tr className="bg-slate-50">
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Delivery</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Payment link</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr
                key={o.ref}
                onClick={() => setSelectedRef(o.ref)}
                className={`cursor-pointer border-t border-slate-200 hover:bg-slate-50 ${selectedRef === o.ref ? "bg-orange-50" : ""}`}
              >
                <td className="px-4 py-3 font-bold text-forge">
                  {o.ref}
                  {o.isSample && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">SAMPLE</span>}
                </td>
                <td className="px-4 py-3">{new Date(o.date).toLocaleDateString()}</td>
                <td className="px-4 py-3">{o.name}<br /><span className="text-slate-500">{o.email}</span></td>
                <td className="px-4 py-3">{o.items.reduce((s, i) => s + i.qty, 0)} pcs</td>
                <td className="px-4 py-3">
                  {o.deliveryLabel ? (
                    <>{o.deliveryLabel} · {o.deliveryDays}d{o.deliveryArrives ? <><br /><span className="text-slate-500">Arrives {new Date(o.deliveryArrives).toLocaleDateString()}</span></> : null}</>
                  ) : (
                    <span className="text-slate-500">Standard</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {o.paymentMethod === "stripe" ? (
                    <>Stripe<br /><span className={`font-bold ${o.paymentStatus === "paid" ? "text-green-700" : "text-amber-700"}`}>{o.paymentStatus === "paid" ? "Paid" : o.paymentStatus === "pending" ? "Awaiting payment" : "Unpaid"}</span></>
                  ) : (
                    <>Pay Later<br /><span className={`font-bold ${o.paymentStatus === "paid" ? "text-green-700" : "text-amber-700"}`}>{o.paymentStatus === "paid" ? "Paid" : "Unpaid"}</span></>
                  )}
                  {o.paymentNote && <><br /><span className="text-xs text-slate-500">{o.paymentNote}</span></>}
                </td>
                <td className="px-4 py-3 font-bold">{moneyOf(o.total)}</td>
                <td className="px-4 py-3">{o.status}</td>
                <td className="px-4 py-3">
                  {isUnpaid(o) ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void copyPayLink(o);
                      }}
                      className="rounded-lg border border-navy px-3 py-1.5 text-xs font-bold text-navy hover:bg-slate-50"
                    >
                      {copiedRef === o.ref ? "✓ Copied" : "Copy pay link"}
                    </button>
                  ) : (
                    <span className="font-bold text-green-700">Paid ✓</span>
                  )}
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr><td colSpan={9} className="px-4 py-6 text-center text-slate-500">No orders yet — place an order through checkout and it will appear here.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-black text-navy">
            Order {selected.ref}
            {selected.isSample && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">SAMPLE</span>}
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            {selected.name} · {selected.email} · {selected.company || "No company"} ·{" "}
            {new Date(selected.date).toLocaleString()}
          </p>
          <div className="mt-4 space-y-2 text-sm">
            {selected.items.map((item, i) => (
              <div key={i} className="flex justify-between gap-3 border-b border-slate-100 pb-2">
                <span>
                  {item.qty} × {item.productName} <span className="text-slate-500">({item.sku})</span>
                  <br /><span className="text-slate-500">{item.configSummary}</span>
                  {item.logoName && <><br /><span className="text-slate-500">Logo: {item.logoName}</span></>}
                </span>
                <span className="font-bold">{moneyOf(item.unitPrice * item.qty)}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span className="font-bold">{moneyOf(selected.subtotal)}</span></div>
            {selected.deliveryLabel && (
              <div className="flex justify-between">
                <span>
                  Delivery — {selected.deliveryLabel} ({selected.deliveryDays} days
                  {selected.deliveryArrives ? `, arrives ${new Date(selected.deliveryArrives).toLocaleDateString()}` : ""})
                </span>
                <span className="font-bold">{(selected.deliveryExtra ?? 0) === 0 ? "Free" : moneyOf(selected.deliveryExtra ?? 0)}</span>
              </div>
            )}
            <div className="flex justify-between"><span>Shipping</span><span className="font-bold">{selected.shipping === 0 ? "Free" : moneyOf(selected.shipping)}</span></div>
            <div className="flex justify-between text-base font-black text-navy"><span>Total</span><span>{moneyOf(selected.total)}</span></div>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="order-delivery" className="font-bold text-navy">Delivery option</label>
              <select
                id="order-delivery"
                value={selected.deliveryOptionId ?? "standard-10"}
                onChange={(e) => changeDelivery(selected, e.target.value)}
                className="ml-3 rounded-lg border border-slate-300 px-3 py-2"
              >
                {loadDeliveryOptions().map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label} — {o.days} days {o.extraCharge === 0 ? "(free)" : `(+${moneyOf(o.extraCharge)})`}
                  </option>
                ))}
              </select>
              <p className="mt-2 text-xs text-slate-500">
                Changing this recomputes the arrival date (order date + days), the extra charge and the total.
              </p>
            </div>
            <div className="text-sm">
              <p className="font-bold text-navy">Payment</p>
              <p className="mt-1 text-slate-700">
                {selected.paymentMethod === "stripe"
                  ? `Stripe — ${selected.paymentStatus === "paid" ? "Paid ✓" : selected.paymentStatus === "pending" ? "Awaiting payment" : "Unpaid"}${selected.stripeSessionId ? ` · Session ${selected.stripeSessionId}` : ""}`
                  : `See Design, Pay Later — ${selected.paymentStatus === "paid" ? "Paid ✓" : "no payment taken yet."}`}
                {selected.poRequested ? " · Net 30 / PO requested." : ""}
              </p>
              {selected.paymentNote && (
                <p className="mt-1 text-slate-700">{selected.paymentNote}</p>
              )}
              {selected.deliveryDate && (
                <p className="mt-1 text-slate-700">Event / in-hands date: {selected.deliveryDate}</p>
              )}
            </div>
          </div>

          {/* Payment link (v6.3) — how a Pay Later customer pays after approval. */}
          {isUnpaid(selected) ? (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="font-black text-navy">Payment link — send this after the customer approves the proof</p>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700">
                <li>Send the free proof (email the customer).</li>
                <li>Customer approves the design.</li>
                <li>Send this payment link — the customer pays by card on Stripe.</li>
                <li>Order shows Paid here (and in your Stripe Dashboard).</li>
              </ol>
              <p className="mt-2 text-xs text-slate-600">
                The link carries the order with it, so it works on the customer&apos;s phone or
                any browser — orders are saved in this browser only until Medusa.
              </p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  id="pay-link-field"
                  readOnly
                  value={selectedPayLink}
                  onFocus={(e) => e.target.select()}
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => void copyPayLink(selected)}
                  className="shrink-0 rounded-lg bg-navy px-4 py-2 text-sm font-bold text-white"
                >
                  {copiedRef === selected.ref ? "✓ Copied" : "Copy payment link"}
                </button>
                <a
                  href={`mailto:${encodeURIComponent(selected.email)}?subject=${encodeURIComponent(`Your BrandForge Promo payment link — Order ${selected.ref}`)}&body=${encodeURIComponent(
                    `Hi ${selected.name},\n\nYour proof for order ${selected.ref} is approved — thank you!\n\nTo start production, please pay ${moneyOf(selected.total)} here:\n${selectedPayLink}\n\n${selected.deliveryLabel ? `Delivery: ${selected.deliveryLabel} (${selected.deliveryDays} days${selected.deliveryArrives ? `, arrives ${new Date(selected.deliveryArrives).toLocaleDateString()}` : ""}).\n` : ""}You pay only after approving your proof, by card on Stripe's secure checkout.\n\nQuestions? Reply to this email or write to support@brandforgepromo.com.\n\nBrandForge Promo`,
                  )}`}
                  className="shrink-0 rounded-lg border border-navy px-4 py-2 text-center text-sm font-bold text-navy hover:bg-slate-50"
                >
                  Email payment link
                </a>
              </div>
              <button
                type="button"
                onClick={() => markPaidManually(selected)}
                className="mt-3 rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-navy hover:border-navy"
              >
                Mark as Paid (paid in Stripe, but this browser missed it)
              </button>
              <p className="mt-1 text-xs text-slate-500">
                Use “Mark as Paid” only when you can see the payment in your Stripe Dashboard —
                e.g. the customer paid on another device and this browser never saw the success page.
              </p>
            </div>
          ) : (
            <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm">
              <p className="font-black text-green-800">
                Paid ✓ {moneyOf(selected.total)}
                {selected.paymentNote ? ` — ${selected.paymentNote}` : ""}
              </p>
              <p className="mt-1 text-slate-700">
                No payment link needed for this order.
                {selected.stripeSessionId ? ` Stripe session ${selected.stripeSessionId}.` : ""}
              </p>
            </div>
          )}
          <div className="mt-5">
            <label htmlFor="order-status" className="font-bold text-navy">Status</label>
            <select
              id="order-status"
              value={selected.status}
              onChange={(e) => changeStatus(selected.ref, e.target.value as OrderStatus)}
              className="ml-3 rounded-lg border border-slate-300 px-3 py-2"
            >
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <p className="mt-2 text-xs text-slate-500">
              Pipeline: New → Proof Sent → Proof Approved → In Production → Shipped → Delivered. Cancelled any time.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
