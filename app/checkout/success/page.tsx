"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { formatShortDate, money } from "@/lib/data";
import { loadOrders } from "@/lib/admin";
import { fetchMongoOrder, updateOrderEverywhere } from "@/lib/storeApi";

type VerifyResult = {
  paid?: boolean;
  paymentStatus?: string;
  amountTotal?: number | null;
  currency?: string;
  customerEmail?: string | null;
  orderRef?: string | null;
  sessionId?: string;
  error?: string;
};

function SuccessInner() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") ?? "";
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [orderRef, setOrderRef] = useState("");

  useEffect(() => {
    if (!sessionId) return;
    fetch(`/api/checkout/verify?session_id=${encodeURIComponent(sessionId)}`)
      .then((r) => r.json())
      .then(async (data: VerifyResult) => {
        setResult(data);
        if (data.paid) {
          // Mark the matching order Paid (linked by Stripe session id,
          // saved on the order before the buyer left for Stripe — or, for
          // a /pay/<ref> payment link, by the order ref in Stripe metadata,
          // since the customer may have paid on another device).
          // v8.5: the order may live only in MongoDB (paid on another
          // device) — fetch it there when this browser has no local copy,
          // and patch MongoDB as well as the local store.
          const localOrders = loadOrders();
          let match =
            localOrders.find((o) => o.stripeSessionId === sessionId) ??
            (data.orderRef ? localOrders.find((o) => o.ref === data.orderRef) : undefined);
          if (!match && data.orderRef) {
            match = (await fetchMongoOrder(data.orderRef)) ?? undefined;
          }
          if (match) {
            // Keep a "Proof Approved" order at that status — payment does
            // not send it backwards. New / Awaiting payment orders move to
            // Proof Sent, as in the cart checkout flow.
            const nextStatus =
              match.status === "New" || match.status === "Awaiting payment"
                ? "Proof Sent"
                : match.status;
            updateOrderEverywhere(match.ref, {
              paymentStatus: "paid",
              status: nextStatus,
              stripeSessionId: sessionId,
            });
            setOrderRef(match.ref);
          } else if (data.orderRef) {
            setOrderRef(data.orderRef);
          }
        } else if (data.orderRef) {
          setOrderRef(data.orderRef);
        }
      })
      .catch(() => setResult({ error: "Could not verify the payment — check your order in the admin." }));
  }, [sessionId]);

  if (!sessionId) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-3xl font-black text-navy">No payment found</h1>
        <p className="mt-3 text-slate-600">This page is shown after a Stripe payment. Your cart may still be waiting at checkout.</p>
        <Link href="/checkout" className="mt-6 inline-block rounded-lg bg-forge px-6 py-3 font-bold text-white">
          Back to checkout →
        </Link>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-3xl font-black text-navy">Verifying your payment…</h1>
        <p className="mt-3 text-slate-600">Checking with Stripe — this takes a few seconds.</p>
      </div>
    );
  }

  if (result.error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-3xl font-black text-navy">Payment check failed</h1>
        <p className="mt-3 text-slate-600">{result.error}</p>
        <p className="mt-3 text-slate-600">
          If money left your account, email{" "}
          <a href="mailto:support@brandforgepromo.com" className="font-bold underline">support@brandforgepromo.com</a>{" "}
          with your order reference{orderRef ? ` ${orderRef}` : ""} and we will check it.
        </p>
        <Link href="/" className="mt-6 inline-block rounded-lg bg-forge px-6 py-3 font-bold text-white">
          Back to the store →
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center">
      <p className="text-5xl">{result.paid ? "✓" : "…"}</p>
      <h1 className="mt-4 text-3xl font-black text-navy">
        {result.paid ? "Payment received — thank you!" : "Payment not confirmed yet"}
      </h1>
      {result.amountTotal != null && (
        <p className="mt-3 text-lg text-slate-600">
          {money(result.amountTotal)} {result.currency?.toUpperCase()}
          {orderRef ? <> · Order <strong>{orderRef}</strong></> : null}
        </p>
      )}
      {result.paid ? (
        <>
          <p className="mt-3 text-slate-600">
            Your order is paid. Our art team will email a free digital proof to{" "}
            <strong>{result.customerEmail ?? "your email"}</strong> within 2–4 business hours.
            Production starts only after you approve the proof.
          </p>
          <p className="mt-3 text-slate-600">
            Delivery date and tracking are shown in the admin order record and in your proof email.
          </p>
        </>
      ) : (
        <p className="mt-3 text-slate-600">
          Stripe reports this payment as “{result.paymentStatus ?? "unknown"}”. If you completed
          payment, wait a minute and check your email — or contact{" "}
          <a href="mailto:support@brandforgepromo.com" className="font-bold underline">support@brandforgepromo.com</a>.
        </p>
      )}
      <p className="mt-3 text-sm text-slate-500">
        {formatShortDate(new Date())} · Paid orders still get a free proof first — nothing prints until you approve it.
      </p>
      <Link href="/lanyards" className="mt-8 inline-block rounded-lg bg-forge px-6 py-3 font-bold text-white">
        Continue shopping →
      </Link>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-2xl px-4 py-16 text-center text-slate-500">Loading…</div>}>
      <SuccessInner />
    </Suspense>
  );
}
