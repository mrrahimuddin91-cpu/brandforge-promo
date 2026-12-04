"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ORDER_STATUSES,
  loadOrders,
  moneyOf,
  type Order,
  type OrderStatus,
} from "@/lib/admin";
import {
  fetchMongoOrder,
  updateOrderEverywhere,
  updateOrderStatusEverywhere,
} from "@/lib/storeApi";
import { buildPayLink } from "@/lib/payLink";
import { deliveryDateFor, loadDeliveryOptions } from "@/lib/delivery";
import {
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminPageHeader,
  PaymentPill,
  SampleBadge,
  StatusPill,
} from "@/components/admin/AdminUI";

// Dedicated order-detail page (v7.1) — the detail used to render inline
// underneath the orders table on /admin/orders. It now lives here, on its
// own page at /admin/orders/BF-xxxxxx, with the same controls as before:
// items + totals, delivery-option change, payment link, Mark as Paid and
// the status pipeline. Nothing was removed, only moved.
export default function AdminOrderDetail() {
  const params = useParams<{ ref: string }>();
  const ref = params.ref;
  const [orders, setOrders] = useState<Order[]>(() => loadOrders());
  const [copied, setCopied] = useState(false);

  function refresh() {
    setOrders(loadOrders());
  }

  // v8.5: the order may live only in MongoDB (placed on another device)
  // — fetch it there when this browser has no local copy.
  useEffect(() => {
    if (loadOrders().some((o) => o.ref === ref)) return;
    let cancelled = false;
    void fetchMongoOrder(ref).then((mongo) => {
      if (cancelled || !mongo) return;
      setOrders((current) => (current.some((o) => o.ref === ref) ? current : [...current, mongo]));
    });
    return () => {
      cancelled = true;
    };
  }, [ref]);

  const order = orders.find((o) => o.ref === ref) ?? null;
  const payLink = order ? buildPayLink(order) : "";

  // Previous / next order by date (oldest first), so the admin can step
  // through orders without going back to the list.
  const neighbours = useMemo(() => {
    const sorted = [...orders].sort((a, b) => a.date.localeCompare(b.date));
    const i = sorted.findIndex((o) => o.ref === ref);
    if (i < 0) return { prev: null as Order | null, next: null as Order | null };
    return { prev: sorted[i - 1] ?? null, next: sorted[i + 1] ?? null };
  }, [orders, ref]);

  function isUnpaid(o: Order): boolean {
    return o.paymentStatus !== "paid";
  }

  async function copyPayLink(o: Order) {
    const link = buildPayLink(o);
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      const el = document.getElementById("pay-link-field") as HTMLInputElement | null;
      el?.focus();
      el?.select();
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  }

  function markPaidManually(o: Order) {
    updateOrderEverywhere(o.ref, { paymentStatus: "paid", paymentNote: "Marked paid manually" });
    refresh();
  }

  function changeStatus(status: OrderStatus) {
    if (!order) return;
    updateOrderStatusEverywhere(order.ref, status);
    refresh();
  }

  function changeDelivery(o: Order, optionId: string) {
    const option = loadDeliveryOptions().find((x) => x.id === optionId);
    if (!option) return;
    const arrives = deliveryDateFor(option, new Date(o.date));
    updateOrderEverywhere(o.ref, {
      deliveryOptionId: option.id,
      deliveryLabel: option.label,
      deliveryDays: option.days,
      deliveryExtra: option.extraCharge,
      deliveryArrives: arrives.toISOString(),
      total: o.subtotal + o.shipping + option.extraCharge,
    });
    refresh();
  }

  if (!order) {
    return (
      <div>
        <Link href="/admin/orders" className="text-sm font-semibold text-forge hover:underline">
          ← Back to orders
        </Link>
        <div className="mt-4">
          <AdminPageHeader
            title="Order not found"
            subtitle={`There is no order ${ref} in the store database or in this browser. It may have been placed before the database switch, in a different browser — check that browser, or go back to the orders list.`}
          />
        </div>
        <AdminCard className="mt-6">
          <AdminEmptyState
            title={`Order ${ref} not found`}
            body="It may have been deleted, or it was placed in a different browser before the database switch."
            action={<AdminButton href="/admin/orders">Back to orders</AdminButton>}
          />
        </AdminCard>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/orders" className="text-sm font-semibold text-forge hover:underline">
          ← Back to orders
        </Link>
        <div className="flex items-center gap-2 text-sm">
          {neighbours.prev ? (
            <Link href={`/admin/orders/${neighbours.prev.ref}`} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:border-navy">
              ← {neighbours.prev.ref}
            </Link>
          ) : (
            <span className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-300">← Previous</span>
          )}
          {neighbours.next ? (
            <Link href={`/admin/orders/${neighbours.next.ref}`} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:border-navy">
              {neighbours.next.ref} →
            </Link>
          ) : (
            <span className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-300">Next →</span>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Order <span className="whitespace-nowrap text-forge">{order.ref}</span>
            {order.isSample && <SampleBadge />}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {order.name} · {order.email} · {order.company || "No company"}
            {order.phone ? ` · ${order.phone}` : ""} ·{" "}
            {new Date(order.date).toLocaleString()}
            {order.source === "admin" ? " · Created in admin" : ""}
          </p>
          {order.totalChangedNote && (
            <p className="mt-2 inline-block rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-800">
              {order.totalChangedNote}
            </p>
          )}
          {order.notes && (
            <p className="mt-2 text-sm text-slate-600">
              <span className="font-semibold">Internal note:</span> {order.notes}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill status={order.status} />
          <PaymentPill
            paid={order.paymentStatus === "paid"}
            label={order.paymentStatus === "paid" ? "Paid" : order.paymentMethod === "stripe" ? "Awaiting payment" : "Pay Later · Unpaid"}
          />
          <AdminButton href={`/admin/orders/${order.ref}/edit`}>Edit order</AdminButton>
          <AdminButton variant="secondary" href={`/admin/orders/${order.ref}/invoice`}>
            Download invoice
          </AdminButton>
          <AdminButton variant="secondary" href={`/admin/orders/${order.ref}/quotation`}>
            Download quotation
          </AdminButton>
        </div>
      </div>

      <AdminCard className="mt-6 p-5 sm:p-6">
        <div className="space-y-2 text-sm">
          {order.items.map((item, i) => (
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
          <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span className="font-semibold tabular-nums">{moneyOf(order.subtotal)}</span></div>
          {order.deliveryLabel && (
            <div className="flex justify-between">
              <span className="text-slate-500">
                Delivery — {order.deliveryLabel} ({order.deliveryDays} days
                {order.deliveryArrives ? `, arrives ${new Date(order.deliveryArrives).toLocaleDateString()}` : ""})
              </span>
              <span className="font-semibold tabular-nums">{(order.deliveryExtra ?? 0) === 0 ? "Free" : moneyOf(order.deliveryExtra ?? 0)}</span>
            </div>
          )}
          <div className="flex justify-between"><span className="text-slate-500">Shipping</span><span className="font-semibold tabular-nums">{order.shipping === 0 ? "Free" : moneyOf(order.shipping)}</span></div>
          <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold text-slate-900"><span>Total</span><span className="tabular-nums">{moneyOf(order.total)}</span></div>
        </div>
        <div className="mt-5 grid gap-5 border-t border-slate-100 pt-5 sm:grid-cols-2">
          <div>
            <label htmlFor="order-delivery" className="text-sm font-semibold text-slate-700">Delivery option</label>
            <select
              id="order-delivery"
              value={order.deliveryOptionId ?? "standard-10"}
              onChange={(e) => changeDelivery(order, e.target.value)}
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
              {order.paymentMethod === "stripe"
                ? `Stripe — ${order.paymentStatus === "paid" ? "Paid ✓" : order.paymentStatus === "pending" ? "Awaiting payment" : "Unpaid"}${order.stripeSessionId ? ` · Session ${order.stripeSessionId}` : ""}`
                : `See Design, Pay Later — ${order.paymentStatus === "paid" ? "Paid ✓" : "no payment taken yet."}`}
              {order.poRequested ? " · Net 30 / PO requested." : ""}
            </p>
            {order.paymentNote && <p className="mt-1 text-slate-600">{order.paymentNote}</p>}
            {order.deliveryDate && <p className="mt-1 text-slate-600">Event / in-hands date: {order.deliveryDate}</p>}
          </div>
        </div>

        {isUnpaid(order) ? (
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
              any browser — the order is now stored in the store database as well.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                id="pay-link-field"
                readOnly
                value={payLink}
                onFocus={(e) => e.target.select()}
                className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() => void copyPayLink(order)}
                className="shrink-0 rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                {copied ? "✓ Copied" : "Copy payment link"}
              </button>
              <a
                href={`mailto:${encodeURIComponent(order.email)}?subject=${encodeURIComponent(`Your BrandForge Promo payment link — Order ${order.ref}`)}&body=${encodeURIComponent(
                  `Hi ${order.name},\n\nYour proof for order ${order.ref} is approved — thank you!\n\nTo start production, please pay ${moneyOf(order.total)} here:\n${payLink}\n\n${order.deliveryLabel ? `Delivery: ${order.deliveryLabel} (${order.deliveryDays} days${order.deliveryArrives ? `, arrives ${new Date(order.deliveryArrives).toLocaleDateString()}` : ""}).\n` : ""}You pay only after approving your proof, by card on Stripe's secure checkout.\n\nQuestions? Reply to this email or write to support@brandforgepromo.com.\n\nBrandForge Promo`,
                )}`}
                className="shrink-0 rounded-lg border border-navy bg-white px-4 py-2 text-center text-sm font-semibold text-navy hover:bg-slate-50"
              >
                Email payment link
              </a>
            </div>
            <button
              type="button"
              onClick={() => markPaidManually(order)}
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
              Paid ✓ {moneyOf(order.total)}
              {order.paymentNote ? ` — ${order.paymentNote}` : ""}
            </p>
            <p className="mt-1 text-slate-600">
              No payment link needed for this order.
              {order.stripeSessionId ? ` Stripe session ${order.stripeSessionId}.` : ""}
            </p>
          </div>
        )}
        <div className="mt-5 border-t border-slate-100 pt-5">
          <label htmlFor="order-status" className="text-sm font-semibold text-slate-700">Status</label>
          <select
            id="order-status"
            value={order.status}
            onChange={(e) => changeStatus(e.target.value as OrderStatus)}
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
    </div>
  );
}
