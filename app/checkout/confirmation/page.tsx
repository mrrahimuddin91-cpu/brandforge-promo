"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { formatShortDate, money } from "@/lib/data";
import { loadOrders, type Order } from "@/lib/admin";
import { fetchMongoOrder } from "@/lib/storeApi";

/**
 * v6.4 — Pay Later confirmation, one-time and idempotent.
 *
 * The old bug: the "Proof request received" screen was in-memory state on
 * /checkout itself (`submitted`). The App Router's client cache could keep
 * that component alive, so revisiting /checkout — or adding a second order
 * and going back to checkout — re-showed the FIRST order's success message
 * instead of a fresh checkout form.
 *
 * Now /checkout never renders a success screen at all. After a Pay Later
 * order is saved (exactly once) and the cart is cleared, the buyer is
 * redirected here with ?ref=BF-xxxxxx. This page reads the order from the
 * persisted store (brandforge_orders), so refreshing it, or opening it
 * again, shows the SAME already-placed order — clearly labelled with its
 * ref and date — and never creates a new order. "Place another order"
 * goes back to shopping, and a fresh /checkout shows a fresh form.
 */
function ConfirmationInner() {
  const searchParams = useSearchParams();
  const ref = searchParams.get("ref") ?? "";
  // v8.5: the order may live in MongoDB (placed on another device) —
  // fetch it there when this browser has no local copy.
  const [order, setOrder] = useState<Order | undefined>(() =>
    ref ? loadOrders().find((o) => o.ref === ref) : undefined,
  );
  const [checkedApi, setCheckedApi] = useState(false);
  useEffect(() => {
    if (!ref || order) return;
    let cancelled = false;
    void fetchMongoOrder(ref).then((mongo) => {
      if (cancelled) return;
      if (mongo) setOrder(mongo);
      setCheckedApi(true);
    });
    return () => {
      cancelled = true;
    };
  }, [ref, order]);

  if (ref && !order && !checkedApi) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-3xl font-black text-navy">Finding your order…</h1>
        <p className="mt-3 text-slate-600">Checking the store database — this takes a few seconds.</p>
      </div>
    );
  }

  if (!ref || !order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-3xl font-black text-navy">Order not found</h1>
        <p className="mt-3 text-slate-600">
          We could not find order {ref ? <strong>{ref}</strong> : "—"} in this
          browser. Orders are saved in this browser only — open the link from
          your confirmation, or check Admin → Orders on the device you ordered
          from.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/lanyards" className="cursor-pointer rounded-lg bg-forge px-6 py-3 font-bold text-white">
            Shop Lanyards →
          </Link>
          <Link href="/checkout" className="cursor-pointer rounded-lg border border-navy px-6 py-3 font-bold text-navy">
            Back to checkout →
          </Link>
        </div>
      </div>
    );
  }

  const deliveryArrives = order.deliveryArrives ? new Date(order.deliveryArrives) : null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center">
      <p className="text-5xl">✓</p>
      <h1 className="mt-4 text-3xl font-black text-navy">Proof request received</h1>
      <p className="mt-3 text-lg text-slate-600">
        Thank you, {order.name || "there"}. Your order <strong>{order.ref}</strong> is in.
        No payment was taken.
      </p>
      <p className="mt-2 text-sm font-semibold text-slate-500">
        Already placed on {formatShortDate(new Date(order.date))} — refreshing
        this page will not place the order again.
      </p>
      <div className="mx-auto mt-6 max-w-lg rounded-xl border border-slate-200 p-5 text-left text-sm">
        {order.items.map((item, i) => (
          <div key={`${item.productSlug}-${i}`} className="flex justify-between gap-3 border-b border-slate-100 py-2 last:border-0">
            <span>
              {item.qty} × {item.productName}
              <span className="block text-slate-500">{item.configSummary}</span>
            </span>
            <span className="font-bold">{money(item.unitPrice * item.qty)}</span>
          </div>
        ))}
        <div className="mt-3 flex justify-between border-t border-slate-200 pt-3 text-lg font-black text-navy">
          <span>Total due after proof approval</span>
          <span>{money(order.total)}</span>
        </div>
      </div>
      <p className="mt-4 text-slate-600">
        Our art team will email a free digital proof to <strong>{order.email}</strong> within
        2–4 business hours. Reply to that email to request changes or approve it —
        you will get a payment link only after you approve the design.
      </p>
      {order.deliveryLabel && (
        <p className="mt-3 text-slate-600">
          Delivery: <strong>{order.deliveryLabel}</strong> — {order.deliveryDays} days
          {deliveryArrives && <> (arrives <strong>{formatShortDate(deliveryArrives)}</strong>)</>}
          {order.deliveryExtra ? <> · +{money(order.deliveryExtra)}</> : null}.
        </p>
      )}
      {order.poRequested && (
        <p className="mt-3 text-slate-600">
          You asked for Net 30 / pay by PO — we will send an invoice with your
          proof, for approval by your finance team.
        </p>
      )}
      <p className="mt-3 text-sm text-slate-500">
        No account was created. After your order, you can save your artwork
        and reorder in one click — we will offer that with your proof email.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/lanyards" className="cursor-pointer rounded-lg bg-forge px-6 py-3 font-bold text-white">
          Place another order →
        </Link>
        <Link href="/cart" className="cursor-pointer rounded-lg border border-navy px-6 py-3 font-bold text-navy">
          View cart →
        </Link>
      </div>
    </div>
  );
}

export default function CheckoutConfirmationPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-2xl px-4 py-16 text-center text-slate-500">Loading…</div>}>
      <ConfirmationInner />
    </Suspense>
  );
}
