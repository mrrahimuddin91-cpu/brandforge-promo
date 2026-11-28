"use client";

import { useState } from "react";
import Link from "next/link";
import { loadOrders, moneyOf, ordersAreSamples, type Order } from "@/lib/admin";

export default function AdminDashboard() {
  // Lazy initialisers read localStorage once on the client; on the server
  // loadOrders() returns the labelled samples, so hydration matches.
  const [orders] = useState<Order[]>(() => loadOrders());
  const [samples] = useState(() => ordersAreSamples());

  const realOrders = orders.filter((o) => !o.isSample);
  const revenue = realOrders.reduce((s, o) => s + o.total, 0);
  const sampleRevenue = orders.filter((o) => o.isSample).reduce((s, o) => s + o.total, 0);
  const pendingProofs = orders.filter((o) => o.status === "New" || o.status === "Proof Sent").length;
  const inProduction = orders.filter((o) => o.status === "In Production").length;
  const recent = [...orders].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

  return (
    <div>
      <h1 className="text-2xl font-black text-navy">Dashboard</h1>
      <p className="mt-1 text-slate-600">
        {samples
          ? "Showing 3 labelled sample orders — place a real order through checkout and it will appear here."
          : "Orders placed through the store checkout appear here."}
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-sm font-bold text-slate-500">Total orders</p>
          <p className="mt-1 text-3xl font-black text-navy">{orders.length}</p>
          <p className="text-xs text-slate-500">{realOrders.length} real · {orders.length - realOrders.length} sample</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-sm font-bold text-slate-500">Revenue (real orders)</p>
          <p className="mt-1 text-3xl font-black text-navy">{moneyOf(revenue)}</p>
          <p className="text-xs text-slate-500">
            {samples ? `Sample orders total ${moneyOf(sampleRevenue)} — not real revenue.` : "From orders in this browser."}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-sm font-bold text-slate-500">Pending proofs</p>
          <p className="mt-1 text-3xl font-black text-navy">{pendingProofs}</p>
          <p className="text-xs text-slate-500">Status New or Proof Sent</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-sm font-bold text-slate-500">In production</p>
          <p className="mt-1 text-3xl font-black text-navy">{inProduction}</p>
          <p className="text-xs text-slate-500">Orders being produced now</p>
        </div>
      </div>

      <h2 className="mt-8 text-lg font-black text-navy">Recent orders</h2>
      <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="bg-slate-50">
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((o) => (
              <tr key={o.ref} className="border-t border-slate-200">
                <td className="px-4 py-3 font-bold">
                  <Link href="/admin/orders" className="text-forge underline">{o.ref}</Link>
                  {o.isSample && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">SAMPLE</span>}
                </td>
                <td className="px-4 py-3">{o.name}<br /><span className="text-slate-500">{o.company || "—"}</span></td>
                <td className="px-4 py-3 font-bold">{moneyOf(o.total)}</td>
                <td className="px-4 py-3">{o.status}</td>
              </tr>
            ))}
            {recent.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-500">No orders yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-4">
        <Link href="/admin/orders" className="font-bold text-forge underline">View all orders →</Link>
      </p>
    </div>
  );
}
