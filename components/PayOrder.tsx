"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { formatShortDate, money } from "@/lib/data";
import { loadOrders, type Order } from "@/lib/admin";
import { fetchMongoOrder, updateOrderEverywhere } from "@/lib/storeApi";
import {
  decodePayLinkSummary,
  orderToPayLinkSummary,
  payLinkArrivalDate,
  type PayLinkSummary,
} from "@/lib/payLink";

type StripeStatus = { configured: boolean; mode: "live" | "test" | "not_configured" };

export default function PayInner() {
  const params = useParams();
  const searchParams = useSearchParams();
  const ref = typeof params.ref === "string" ? params.ref : "";
  const encoded = searchParams.get("o");

  // The order, derived during render (no setState-in-effect): first the
  // order encoded in the link (works on any device), then — as a
  // fallback — an order saved in THIS browser, then (v8.5) the order in
  // MongoDB, fetched after mount.
  const [mongoOrder, setMongoOrder] = useState<Order | null>(null);
  useEffect(() => {
    if (encoded || !ref) return;
    let cancelled = false;
    void fetchMongoOrder(ref).then((o) => {
      if (!cancelled && o) setMongoOrder(o);
    });
    return () => {
      cancelled = true;
    };
  }, [encoded, ref]);
  const summary: PayLinkSummary | null = useMemo(() => {
    const fromLink = decodePayLinkSummary(encoded);
    if (fromLink) return fromLink;
    const local = loadOrders().find((o: Order) => o.ref === ref);
    if (local) return orderToPayLinkSummary(local);
    return mongoOrder ? orderToPayLinkSummary(mongoOrder) : null;
  }, [encoded, ref, mongoOrder]);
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
  const arrives = summary ? payLinkArrivalDate(summary) : null;

  async function payNow() {
    if (!summary || !stripeReady) return;
    setStripeError("");
    setPaying(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: summary.items.map((i) => ({
            productSlug: i.productSlug,
            qty: i.qty,
            unitPrice: i.unitPrice,
            productName: i.productName,
          })),
          delivery: summary.deliveryLabel
            ? {
                label: summary.deliveryLabel,
                days: summary.deliveryDays ?? 10,
                extraCharge: summary.deliveryExtra ?? 0,
              }
            : { label: "Standard", days: 10, extraCharge: 0 },
          email: summary.email,
          orderRef: summary.ref,
          payLink: true,
        }),
      });
      const data = (await res.json()) as { url?: string; sessionId?: string; error?: string };
      if (!res.ok || !data.url) {
        setStripeError(
          data.error ??
            "Stripe could not start checkout. Please contact support@brandforgepromo.com with your order reference.",
        );
        setPaying(false);
        return;
      }
      // Link this Stripe session to the order in THIS browser, so the
      // success page (and the admin) can mark it Paid on return.
      // v8.5: also patch MongoDB, so a payment made on another device is
      // recorded server-side even when this browser has no local copy.
      if (data.sessionId) {
        updateOrderEverywhere(summary.ref, { stripeSessionId: data.sessionId, paymentStatus: "pending" });
      }
      window.location.href = data.url;
    } catch {
      setStripeError(
        "Could not reach the payment server. Please try again or contact support@brandforgepromo.com.",
      );
      setPaying(false);
    }
  }

  if (!summary) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-3xl font-black text-navy">Order not found in this browser</h1>
        <p className="mt-3 text-slate-600">
          We could not find order <strong>{ref || "—"}</strong> from this link.
          Payment links carry your order with them, so please open the exact link the
          store sent you (check your email for the payment link) — do not type the
          order number in by hand.
        </p>
        <p className="mt-3 text-slate-600">
          Still stuck? Email{" "}
          <a href="mailto:support@brandforgepromo.com" className="font-bold underline">
            support@brandforgepromo.com
          </a>{" "}
          with your order reference and we will send a fresh payment link.
        </p>
        <Link href="/" className="mt-8 inline-block rounded-lg bg-forge px-6 py-3 font-bold text-white">
          Back to the store →
        </Link>
      </div>
    );
  }

  const proofApproved = summary.status === "Proof Approved";

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-black text-navy">Pay for your order</h1>
      <p className="mt-2 text-slate-600">
        Order <strong>{summary.ref}</strong> · {summary.name}
        {summary.company ? ` · ${summary.company}` : ""}
      </p>

      <div className="mt-6 rounded-xl border border-slate-200 bg-green-50 p-4 text-sm text-green-900">
        <strong>
          {proofApproved
            ? "Your proof is approved — pay now to start production."
            : "Pay now to start production."}
        </strong>{" "}
        Your free proof still comes first on every order — nothing prints until you approve it.
        {proofApproved ? "" : " If you have not approved your proof yet, pay only after you approve it."}
      </div>

      <div className="mt-6 rounded-xl border border-slate-200 p-5">
        <h2 className="font-black text-navy">Your order</h2>
        <div className="mt-3 space-y-2 text-sm">
          {summary.items.map((item, i) => (
            <div key={i} className="flex justify-between gap-3 border-b border-slate-100 pb-2">
              <span>
                {item.qty} × {item.productName} <span className="text-slate-500">({item.sku})</span>
                <br />
                <span className="text-slate-500">{item.configSummary}</span>
              </span>
              <span className="font-bold">{money(item.unitPrice * item.qty)}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 space-y-1 text-sm">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span className="font-bold">{money(summary.subtotal)}</span>
          </div>
          {summary.deliveryLabel && (
            <div className="flex justify-between">
              <span>
                Delivery — {summary.deliveryLabel} ({summary.deliveryDays} days
                {arrives ? `, arrives ${formatShortDate(arrives)}` : ""})
              </span>
              <span className="font-bold">
                {(summary.deliveryExtra ?? 0) === 0 ? "Free" : money(summary.deliveryExtra ?? 0)}
              </span>
            </div>
          )}
          <div className="flex justify-between">
            <span>Shipping</span>
            <span className="font-bold">{summary.shipping === 0 ? "Free" : money(summary.shipping)}</span>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2 text-lg font-black text-navy">
            <span>All-in total</span>
            <span>{money(summary.total)}</span>
          </div>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          This is the full amount — no extra charges at checkout. The final amount is confirmed
          on Stripe&apos;s secure checkout page.
        </p>
      </div>

      <div className="mt-6 rounded-xl border border-slate-200 p-5">
        {stripeError && (
          <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700">{stripeError}</p>
        )}
        <button
          type="button"
          disabled={!stripeReady || paying}
          onClick={payNow}
          className="cursor-pointer w-full rounded-lg bg-forge px-4 py-3 font-bold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {paying
            ? "Starting secure Stripe checkout…"
            : stripeReady
              ? `Pay ${money(summary.total)} Now with Stripe →`
              : "Pay Now with Stripe"}
        </button>
        {!stripeReady && (
          <p className="mt-3 text-sm font-semibold text-amber-700">
            Card payments are not connected yet — the store will send a new link once Stripe is
            connected. Please do not pay by any other link.
          </p>
        )}
        <p className="mt-3 text-center text-xs text-slate-600">
          Card payments run on Stripe&apos;s hosted checkout — Visa · Mastercard · Amex · Apple Pay ·
          Google Pay. We never ask for card details on this page. ·{" "}
          <a href="mailto:support@brandforgepromo.com" className="font-bold underline">
            support@brandforgepromo.com
          </a>
        </p>
      </div>

      <p className="mt-4 text-center text-sm text-slate-500">
        Paid already? Check your email for the receipt, or contact us with order{" "}
        <strong>{summary.ref}</strong>.
      </p>
    </div>
  );
}
