"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { loadOrders, moneyOf, type Order } from "@/lib/admin";
import { fetchMongoOrders, mergeMongoOrders, updateOrderStatusEverywhere } from "@/lib/storeApi";
import { AdminPageHeader } from "@/components/admin/AdminUI";

export default function AdminProofs() {
  const [orders, setOrders] = useState<Order[]>(() => loadOrders());

  function refresh() {
    setOrders(loadOrders());
  }

  // v8.5: proofs also cover orders that live in MongoDB.
  useEffect(() => {
    let cancelled = false;
    void fetchMongoOrders().then((mongo) => {
      if (cancelled || !mongo) return;
      setOrders((current) => mergeMongoOrders(current, mongo));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const awaiting = orders.filter((o) => o.status === "New" || o.status === "Proof Sent");

  function mark(ref: string, status: "Proof Sent" | "Proof Approved") {
    updateOrderStatusEverywhere(ref, status);
    refresh();
  }

  return (
    <div>
      <AdminPageHeader
        title="Proofs"
        subtitle="Orders waiting for a free digital proof. The art team emails the proof within 2–4 business hours and the customer approves it before anything is produced."
      />
      <div className="mt-6 space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600 shadow-sm">
        <p><strong>Proof rules (from our reference model):</strong></p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Up to 5 rounds of proof revisions are free; after that, revisions cost $10 each unless the change fixes an error on our side.</li>
          <li>Standard orders: if the customer does not reply within 48 hours, the order goes into production as placed so it can meet its delivery date.</li>
          <li>Rush orders (4 business days or less) go into production 6 hours after ordering; the fastest 2-day turnaround waits 1 hour.</li>
          <li>Nothing goes into production until the proof is approved — or the deadline above passes.</li>
        </ul>
        <p className="text-xs">Email sending is not connected in v2 — in this version, “Mark proof sent” records that the proof was sent; the email itself is sent by the art team for now.</p>
      </div>

      <div className="mt-6 space-y-4">
        {awaiting.map((o) => (
          <div key={o.ref} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-black text-navy">
                  <Link href={`/admin/orders/${o.ref}`} className="hover:underline">{o.ref}</Link>
                  {o.isSample && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">SAMPLE</span>}
                </p>
                <p className="text-sm text-slate-600">{o.name} · {o.email} · {o.company || "No company"}</p>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">{o.status}</span>
            </div>
            <div className="mt-3 space-y-1 text-sm">
              {o.items.map((item, i) => (
                <p key={i}>
                  {item.qty} × {item.productName} — {item.configSummary}
                  {item.logoName && <span className="text-slate-500"> · Logo: {item.logoName}</span>}
                </p>
              ))}
            </div>
            <p className="mt-2 text-sm">
              Total <strong>{moneyOf(o.total)}</strong> · Revisions used: {o.revisionsUsed ?? 0} of 5 free
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => mark(o.ref, "Proof Sent")}
                disabled={o.status === "Proof Sent"}
                className="rounded-lg bg-navy px-4 py-2 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                Mark proof sent
              </button>
              <button
                type="button"
                onClick={() => mark(o.ref, "Proof Approved")}
                className="rounded-lg bg-forge px-4 py-2 text-sm font-bold text-white hover:bg-orange-600"
              >
                Approve proof
              </button>
            </div>
          </div>
        ))}
        {awaiting.length === 0 && (
          <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-500">
            No orders are waiting for a proof.
          </p>
        )}
      </div>
    </div>
  );
}
