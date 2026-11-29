"use client";

import { useEffect, useMemo, useState } from "react";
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
import {
  AdminButton,
  AdminCard,
  AdminIcon,
  AdminPageHeader,
  PaymentPill,
  SampleBadge,
  StatusPill,
} from "@/components/admin/AdminUI";

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>(() => loadOrders());
  const [samples, setSamples] = useState(() => ordersAreSamples());
  const [selectedRef, setSelectedRef] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // Top-bar search in the admin shell dispatches this event.
  useEffect(() => {
    function onSearch(e: Event) {
      setQuery((e as CustomEvent<string>).detail ?? "");
    }
    window.addEventListener("brandforge-admin-search", onSearch as EventListener);
    return () => window.removeEventListener("brandforge-admin-search", onSearch as EventListener);
  }, []);

  function refresh() {
    setOrders(loadOrders());
    setSamples(ordersAreSamples());
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => (statusFilter === "All" ? true : o.status === statusFilter)).filter((o) => {
      if (!q) return true;
      return [o.ref, o.name, o.email, o.company].some((v) => v.toLowerCase().includes(q));
    });
  }, [orders, query, statusFilter]);

  const selected = orders.find((o) => o.ref === selectedRef) ?? null;
  const selectedPayLink = selected ? buildPayLink(selected) : "";

  function isUnpaid(o: Order): boolean {
    return o.paymentStatus !== "paid";
  }

  async function copyPayLink(order: Order) {
    const link = buildPayLink(order);
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      const el = document.getElementById("pay-link-field") as HTMLInputElement | null;
      el?.focus();
      el?.select();
      return;
    }
    setCopiedRef(order.ref);
    window.setTimeout(() => setCopiedRef((r) => (r === order.ref ? null : r)), 2500);
  }

  function markPaidManually(order: Order) {
    updateOrder(order.ref, { paymentStatus: "paid", paymentNote: "Marked paid manually" });
    refresh();
  }

  function changeStatus(ref: string, status: OrderStatus) {
    updateOrderStatus(ref, status);
    refresh();
  }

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
      <AdminPageHeader
        title="Orders"
        subtitle="Every order placed through checkout, in this browser. Click a row to see the order, its proof and payment link."
        actions={samples && orders.length > 0 ? (
          <AdminButton variant="secondary" onClick={() => { clearSampleOrders(); refresh(); }}>
            Clear sample orders
          </AdminButton>
        ) : undefined}
      />

      {/* Filters */}
      <div className="mt-6 flex flex-wrap gap-3">
        <div className="relative min-w-52 flex-1">
          <AdminIcon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order, customer or email…"
            aria-label="Search orders"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/20"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-navy focus:outline-none"
        >
          <option value="All">All statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      <p className="mt-3 text-sm text-slate-500">
        {filtered.length} of {orders.length} orders
      </p>

      {/* Table — sized to fit the content column, no wide Payment link column. */}
      <AdminCard className="mt-3 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60 text-xs uppercase tracking-wide text-slate-400">
                <th className="px-4 py-3 font-semibold">Order</th>
                <th className="px-3 py-3 font-semibold">Date</th>
                <th className="px-3 py-3 font-semibold">Customer</th>
                <th className="px-3 py-3 text-right font-semibold">Items</th>
                <th className="px-3 py-3 font-semibold">Delivery</th>
                <th className="px-3 py-3 font-semibold">Payment</th>
                <th className="px-3 py-3 text-right font-semibold">Total</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Pay link</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr
                  key={o.ref}
                  onClick={() => setSelectedRef(o.ref)}
                  className={`cursor-pointer border-t border-slate-100 hover:bg-slate-50 ${selectedRef === o.ref ? "bg-orange-50/60" : ""}`}
                >
                  <td className="whitespace-nowrap px-4 py-3 font-semibold text-forge">
                    {o.ref}
                    {o.isSample && <SampleBadge />}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-slate-600">{new Date(o.date).toLocaleDateString()}</td>
                  <td className="max-w-48 px-3 py-3">
                    <span className="block truncate font-medium text-slate-800" title={o.name}>{o.name}</span>
                    <span className="block max-w-44 truncate text-xs text-slate-400" title={o.email}>{o.email}</span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{o.items.reduce((s, i) => s + i.qty, 0)} pcs</td>
                  <td className="px-3 py-3 text-slate-600">
                    {o.deliveryLabel ? (
                      <>
                        <span className="block whitespace-nowrap">{o.deliveryLabel} · {o.deliveryDays}d</span>
                        {o.deliveryArrives && <span className="block text-xs text-slate-400">Arrives {new Date(o.deliveryArrives).toLocaleDateString()}</span>}
                      </>
                    ) : (
                      <span className="text-slate-400">Standard</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <PaymentPill
                      paid={o.paymentStatus === "paid"}
                      label={o.paymentStatus === "paid" ? "Paid" : o.paymentMethod === "stripe" ? "Awaiting payment" : "Pay Later · Unpaid"}
                    />
                    {o.paymentNote && <span className="mt-1 block text-xs text-slate-400">{o.paymentNote}</span>}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-slate-900 tabular-nums">{moneyOf(o.total)}</td>
                  <td className="px-3 py-3"><StatusPill status={o.status} /></td>
                  <td className="px-4 py-3 text-right">
                    {isUnpaid(o) ? (
                      <button
                        type="button"
                        title={`Copy payment link for ${o.ref}`}
                        aria-label={`Copy payment link for ${o.ref}`}
                        onClick={(e) => { e.stopPropagation(); void copyPayLink(o); }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-navy hover:text-navy"
                      >
                        <AdminIcon name="link" className="h-3.5 w-3.5" />
                        {copiedRef === o.ref ? "Copied" : "Copy link"}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-700">
                        <AdminIcon name="check" className="h-3.5 w-3.5" /> Paid
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-500">
                    {orders.length === 0
                      ? "No orders yet — place an order through checkout and it will appear here."
                      : "No orders match this search or filter."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </AdminCard>

      {selected && (
        <AdminCard className="mt-6 p-5 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900">
            Order <span className="whitespace-nowrap text-forge">{selected.ref}</span>
            {selected.isSample && <SampleBadge />}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {selected.name} · {selected.email} · {selected.company || "No company"} ·{" "}
            {new Date(selected.date).toLocaleString()}
          </p>
          <div className="mt-4 space-y-2 text-sm">
            {selected.items.map((item, i) => (
              <div key={i} className="flex justify-between gap-3 border-b border-slate-100 pb-2">
                <span>
                  {item.qty} × {item.productName} <span className="text-slate-400">({item.sku})</span>
                  <br /><span className="text-slate-500">{item.configSummary}</span>
                  {item.logoName && <><br /><span className="text-slate-500">Logo: {item.logoName}</span></>}
                </span>
                <span className="font-semibold tabular-nums">{moneyOf(item.unitPrice * item.qty)}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span className="font-semibold tabular-nums">{moneyOf(selected.subtotal)}</span></div>
            {selected.deliveryLabel && (
              <div className="flex justify-between">
                <span className="text-slate-500">
                  Delivery — {selected.deliveryLabel} ({selected.deliveryDays} days
                  {selected.deliveryArrives ? `, arrives ${new Date(selected.deliveryArrives).toLocaleDateString()}` : ""})
                </span>
                <span className="font-semibold tabular-nums">{(selected.deliveryExtra ?? 0) === 0 ? "Free" : moneyOf(selected.deliveryExtra ?? 0)}</span>
              </div>
            )}
            <div className="flex justify-between"><span className="text-slate-500">Shipping</span><span className="font-semibold tabular-nums">{selected.shipping === 0 ? "Free" : moneyOf(selected.shipping)}</span></div>
            <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold text-slate-900"><span>Total</span><span className="tabular-nums">{moneyOf(selected.total)}</span></div>
          </div>
          <div className="mt-5 grid gap-5 border-t border-slate-100 pt-5 sm:grid-cols-2">
            <div>
              <label htmlFor="order-delivery" className="text-sm font-semibold text-slate-700">Delivery option</label>
              <select
                id="order-delivery"
                value={selected.deliveryOptionId ?? "standard-10"}
                onChange={(e) => changeDelivery(selected, e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy focus:outline-none"
              >
                {loadDeliveryOptions().map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label} — {o.days} days {o.extraCharge === 0 ? "(free)" : `(+${moneyOf(o.extraCharge)})`}
                  </option>
                ))}
              </select>
              <p className="mt-2 text-xs text-slate-400">
                Changing this recomputes the arrival date (order date + days), the extra charge and the total.
              </p>
            </div>
            <div className="text-sm">
              <p className="font-semibold text-slate-700">Payment</p>
              <p className="mt-1 text-slate-600">
                {selected.paymentMethod === "stripe"
                  ? `Stripe — ${selected.paymentStatus === "paid" ? "Paid ✓" : selected.paymentStatus === "pending" ? "Awaiting payment" : "Unpaid"}${selected.stripeSessionId ? ` · Session ${selected.stripeSessionId}` : ""}`
                  : `See Design, Pay Later — ${selected.paymentStatus === "paid" ? "Paid ✓" : "no payment taken yet."}`}
                {selected.poRequested ? " · Net 30 / PO requested." : ""}
              </p>
              {selected.paymentNote && <p className="mt-1 text-slate-600">{selected.paymentNote}</p>}
              {selected.deliveryDate && <p className="mt-1 text-slate-600">Event / in-hands date: {selected.deliveryDate}</p>}
            </div>
          </div>

          {isUnpaid(selected) ? (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="font-bold text-slate-900">Payment link — send this after the customer approves the proof</p>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-600">
                <li>Send the free proof (email the customer).</li>
                <li>Customer approves the design.</li>
                <li>Send this payment link — the customer pays by card on Stripe.</li>
                <li>Order shows Paid here (and in your Stripe Dashboard).</li>
              </ol>
              <p className="mt-2 text-xs text-slate-500">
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
                  className="shrink-0 rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  {copiedRef === selected.ref ? "✓ Copied" : "Copy payment link"}
                </button>
                <a
                  href={`mailto:${encodeURIComponent(selected.email)}?subject=${encodeURIComponent(`Your BrandForge Promo payment link — Order ${selected.ref}`)}&body=${encodeURIComponent(
                    `Hi ${selected.name},\n\nYour proof for order ${selected.ref} is approved — thank you!\n\nTo start production, please pay ${moneyOf(selected.total)} here:\n${selectedPayLink}\n\n${selected.deliveryLabel ? `Delivery: ${selected.deliveryLabel} (${selected.deliveryDays} days${selected.deliveryArrives ? `, arrives ${new Date(selected.deliveryArrives).toLocaleDateString()}` : ""}).\n` : ""}You pay only after approving your proof, by card on Stripe's secure checkout.\n\nQuestions? Reply to this email or write to support@brandforgepromo.com.\n\nBrandForge Promo`,
                  )}`}
                  className="shrink-0 rounded-lg border border-navy bg-white px-4 py-2 text-center text-sm font-semibold text-navy hover:bg-slate-50"
                >
                  Email payment link
                </a>
              </div>
              <button
                type="button"
                onClick={() => markPaidManually(selected)}
                className="mt-3 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:border-navy"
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
              <p className="font-bold text-green-800">
                Paid ✓ {moneyOf(selected.total)}
                {selected.paymentNote ? ` — ${selected.paymentNote}` : ""}
              </p>
              <p className="mt-1 text-slate-600">
                No payment link needed for this order.
                {selected.stripeSessionId ? ` Stripe session ${selected.stripeSessionId}.` : ""}
              </p>
            </div>
          )}
          <div className="mt-5 border-t border-slate-100 pt-5">
            <label htmlFor="order-status" className="text-sm font-semibold text-slate-700">Status</label>
            <select
              id="order-status"
              value={selected.status}
              onChange={(e) => changeStatus(selected.ref, e.target.value as OrderStatus)}
              className="ml-3 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy focus:outline-none"
            >
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <p className="mt-2 text-xs text-slate-400">
              Pipeline: New → Proof Sent → Proof Approved → In Production → Shipped → Delivered. Cancelled any time.
            </p>
          </div>
        </AdminCard>
      )}
    </div>
  );
}
