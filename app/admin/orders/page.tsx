"use client";

import { useState } from "react";
import {
  ORDER_STATUSES,
  clearSampleOrders,
  loadOrders,
  moneyOf,
  ordersAreSamples,
  updateOrderStatus,
  type Order,
  type OrderStatus,
} from "@/lib/admin";

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>(() => loadOrders());
  const [samples, setSamples] = useState(() => ordersAreSamples());
  const [selectedRef, setSelectedRef] = useState<string | null>(null);

  function refresh() {
    setOrders(loadOrders());
    setSamples(ordersAreSamples());
  }

  const selected = orders.find((o) => o.ref === selectedRef) ?? null;

  function changeStatus(ref: string, status: OrderStatus) {
    updateOrderStatus(ref, status);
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
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="bg-slate-50">
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Status</th>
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
                <td className="px-4 py-3 font-bold">{moneyOf(o.total)}</td>
                <td className="px-4 py-3">{o.status}</td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-500">No orders yet — place an order through checkout and it will appear here.</td></tr>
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
            <div className="flex justify-between"><span>Shipping</span><span className="font-bold">{selected.shipping === 0 ? "Free" : moneyOf(selected.shipping)}</span></div>
            <div className="flex justify-between text-base font-black text-navy"><span>Total</span><span>{moneyOf(selected.total)}</span></div>
          </div>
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
