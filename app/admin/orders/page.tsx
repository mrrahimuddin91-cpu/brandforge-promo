"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ORDER_STATUSES,
  clearSampleOrders,
  loadOrders,
  moneyOf,
  ordersAreSamples,
  type Order,
} from "@/lib/admin";
import { buildPayLink } from "@/lib/payLink";
import {
  AdminButton,
  AdminCard,
  AdminIcon,
  AdminPageHeader,
  PaymentPill,
  SampleBadge,
  StatusPill,
} from "@/components/admin/AdminUI";

// Orders list (v7.1) — a clean table only. The order detail used to open
// inline underneath this table; it now lives on its own page at
// /admin/orders/[ref]. Clicking a row (or the order ref) navigates there.
export default function AdminOrders() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>(() => loadOrders());
  const [samples, setSamples] = useState(() => ordersAreSamples());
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

  function isUnpaid(o: Order): boolean {
    return o.paymentStatus !== "paid";
  }

  async function copyPayLink(order: Order) {
    const link = buildPayLink(order);
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      return;
    }
    setCopiedRef(order.ref);
    window.setTimeout(() => setCopiedRef((r) => (r === order.ref ? null : r)), 2500);
  }

  return (
    <div>
      <AdminPageHeader
        title="Orders"
        subtitle="Every order placed through checkout, in this browser. Click a row to open the order on its own page — its proof and payment link live there."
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
                  onClick={() => router.push(`/admin/orders/${o.ref}`)}
                  className="cursor-pointer border-t border-slate-100 hover:bg-slate-50"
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
    </div>
  );
}
