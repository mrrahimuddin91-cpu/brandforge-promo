"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ORDER_STATUSES,
  clearSampleOrders,
  loadOrders,
  moneyOf,
  ordersAreSamples,
  type Order,
  type OrderStatus,
} from "@/lib/admin";
import {
  fetchMongoOrders,
  mergeMongoOrders,
  updateOrderStatusEverywhere,
} from "@/lib/storeApi";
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

const SAMPLES_FILTER = "__samples";

// Orders list (v7.2) — a clean table with a status summary bar, multi-select
// + bulk actions, and per-order actions. The order detail lives on its own
// page at /admin/orders/[ref]; clicking a row navigates there. Checkboxes
// and action buttons never navigate (stopPropagation).
export default function AdminOrders() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>(() => loadOrders());
  const [samples, setSamples] = useState(() => ordersAreSamples());
  const [copiedRef, setCopiedRef] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<OrderStatus>("Proof Sent");
  const [bulkMsg, setBulkMsg] = useState("");
  const [menu, setMenu] = useState<{ ref: string; top: number; left: number } | null>(null);
  const selectAllRef = useRef<HTMLInputElement | null>(null);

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

  // v8.5: orders now also live in MongoDB — fetch them after mount and
  // merge them in (MongoDB wins for a ref it has; orders that exist only
  // in this browser, e.g. placed before the MongoDB switch, are kept).
  // If MongoDB is unconfigured/unreachable the list stays local-only.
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

  // Real orders only for the status counts (v7 Dashboard rule: samples are
  // never counted as real). Samples get their own, clearly labelled chip.
  const realOrders = useMemo(() => orders.filter((o) => !o.isSample), [orders]);
  const sampleOrders = useMemo(() => orders.filter((o) => o.isSample), [orders]);
  const counts = useMemo(() => {
    const c: Record<string, number> = { All: realOrders.length, [SAMPLES_FILTER]: sampleOrders.length };
    for (const s of ORDER_STATUSES) c[s] = realOrders.filter((o) => o.status === s).length;
    return c;
  }, [realOrders, sampleOrders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base =
      statusFilter === SAMPLES_FILTER
        ? sampleOrders
        : statusFilter === "All"
          ? realOrders
          : realOrders.filter((o) => o.status === statusFilter);
    if (!q) return base;
    return base.filter((o) =>
      [o.ref, o.name, o.email, o.company].some((v) => v.toLowerCase().includes(q)),
    );
  }, [query, statusFilter, realOrders, sampleOrders]);

  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const allFilteredSelected = filtered.length > 0 && filtered.every((o) => selectedSet.has(o.ref));
  const someFilteredSelected = filtered.some((o) => selectedSet.has(o.ref));

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someFilteredSelected && !allFilteredSelected;
    }
  }, [someFilteredSelected, allFilteredSelected]);

  function toggleOne(ref: string) {
    setSelected((prev) => (prev.includes(ref) ? prev.filter((r) => r !== ref) : [...prev, ref]));
  }

  function toggleAll() {
    setSelected((prev) => {
      const refs = filtered.map((o) => o.ref);
      const allSelected = refs.length > 0 && refs.every((r) => prev.includes(r));
      return allSelected ? prev.filter((r) => !refs.includes(r)) : [...new Set([...prev, ...refs])];
    });
  }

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

  function changeOneStatus(ref: string, status: OrderStatus) {
    updateOrderStatusEverywhere(ref, status);
    setMenu(null);
    refresh();
  }

  function applyBulkStatus() {
    if (selected.length === 0) return;
    if (bulkStatus === "Cancelled" && !window.confirm(`Cancel ${selected.length} selected order(s)? This cannot be undone from the bulk bar.`)) {
      return;
    }
    selected.forEach((ref) => updateOrderStatusEverywhere(ref, bulkStatus));
    setBulkMsg(`Status updated to “${bulkStatus}” for ${selected.length} order(s).`);
    setSelected([]);
    refresh();
    window.setTimeout(() => setBulkMsg(""), 5000);
  }

  function bulkDocs(kind: "invoices" | "quotations") {
    if (selected.length === 0) return;
    router.push(`/admin/orders/${kind}?refs=${selected.map(encodeURIComponent).join(",")}`);
  }

  function openMenu(e: React.MouseEvent<HTMLButtonElement>, ref: string) {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setMenu((m) =>
      m?.ref === ref
        ? null
        : { ref, top: rect.bottom + 4, left: Math.max(8, rect.right - 224) },
    );
  }

  const menuOrder = menu ? orders.find((o) => o.ref === menu.ref) ?? null : null;

  return (
    <div>
      <AdminPageHeader
        title="Orders"
        subtitle="Every order placed through checkout — and every order created here in the admin — now in the store database, so they show on any device. Orders placed before the database switch still live only in the browser they were placed in. Click a row to open the order on its own page — its proof and payment link live there."
        actions={
          <>
            {samples && orders.length > 0 && (
              <AdminButton variant="secondary" onClick={() => { clearSampleOrders(); refresh(); }}>
                Clear sample orders
              </AdminButton>
            )}
            <AdminButton href="/admin/orders/new">+ Create order</AdminButton>
          </>
        }
      />

      {/* Status summary bar — real counts only; samples have their own chip. */}
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter orders by status">
        {[{ label: "All", value: "All" }, ...ORDER_STATUSES.map((s) => ({ label: s, value: s }))].map((chip) => {
          const active = statusFilter === chip.value;
          const count = counts[chip.value] ?? 0;
          return (
            <button
              key={chip.value}
              type="button"
              onClick={() => setStatusFilter(chip.value)}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                active
                  ? "border-navy bg-navy text-white shadow-sm"
                  : count === 0
                    ? "border-slate-200 bg-white text-slate-400 hover:border-slate-300"
                    : "border-slate-300 bg-white text-slate-700 hover:border-navy hover:text-navy"
              }`}
            >
              {chip.label}
              <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"}`}>
                {count}
              </span>
            </button>
          );
        })}
        {sampleOrders.length > 0 && (
          <button
            type="button"
            onClick={() => setStatusFilter(SAMPLES_FILTER)}
            aria-pressed={statusFilter === SAMPLES_FILTER}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
              statusFilter === SAMPLES_FILTER
                ? "border-amber-600 bg-amber-600 text-white shadow-sm"
                : "border-amber-300 bg-amber-50 text-amber-800 hover:border-amber-500"
            }`}
          >
            Samples
            <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-amber-800">
              {counts[SAMPLES_FILTER]}
            </span>
          </button>
        )}
      </div>
      <p className="mt-2 text-xs text-slate-400">
        Counts are real orders only — sample orders are listed separately under Samples and never counted as sales.
      </p>

      {/* Filters */}
      <div className="mt-4 flex flex-wrap gap-3">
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
          {sampleOrders.length > 0 && <option value={SAMPLES_FILTER}>Samples only</option>}
        </select>
      </div>

      {bulkMsg && (
        <p className="mt-3 rounded-lg border border-green-200 bg-green-50 px-4 py-2.5 text-sm font-semibold text-green-800">
          {bulkMsg}
        </p>
      )}

      {/* Bulk-action bar — only when something is selected. */}
      {selected.length > 0 && (
        <div className="sticky top-16 z-20 mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-navy/20 bg-navy px-4 py-3 text-white shadow-md">
          <span className="text-sm font-bold">{selected.length} selected</span>
          <button type="button" onClick={() => setSelected([])} className="text-sm font-semibold text-white/80 underline hover:text-white">
            Clear
          </button>
          <span className="hidden h-5 w-px bg-white/25 sm:block" />
          <label htmlFor="bulk-status" className="text-sm font-semibold">Change status to</label>
          <select
            id="bulk-status"
            value={bulkStatus}
            onChange={(e) => setBulkStatus(e.target.value as OrderStatus)}
            className="rounded-lg border border-white/30 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-900 focus:outline-none"
          >
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={applyBulkStatus}
            className="rounded-lg bg-white px-3.5 py-1.5 text-sm font-bold text-navy hover:bg-slate-100"
          >
            Apply
          </button>
          <span className="hidden h-5 w-px bg-white/25 sm:block" />
          <button
            type="button"
            onClick={() => bulkDocs("invoices")}
            className="rounded-lg border border-white/40 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-white/10"
          >
            Download invoices
          </button>
          <button
            type="button"
            onClick={() => bulkDocs("quotations")}
            className="rounded-lg border border-white/40 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-white/10"
          >
            Download quotations
          </button>
        </div>
      )}

      <p className="mt-3 text-sm text-slate-500">
        {filtered.length} of {orders.length} orders
      </p>

      {/* Table — sized to fit the content column; Actions is one compact column. */}
      <AdminCard className="mt-3 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60 text-xs uppercase tracking-wide text-slate-400">
                <th className="w-10 px-3 py-3">
                  <input
                    ref={selectAllRef}
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={toggleAll}
                    aria-label="Select all orders on this page"
                    className="h-4 w-4 accent-navy"
                  />
                </th>
                <th className="px-3 py-3 font-semibold">Order</th>
                <th className="px-3 py-3 font-semibold">Date</th>
                <th className="px-3 py-3 font-semibold">Customer</th>
                <th className="px-3 py-3 text-right font-semibold">Items</th>
                <th className="px-3 py-3 font-semibold">Delivery</th>
                <th className="px-3 py-3 font-semibold">Payment</th>
                <th className="px-3 py-3 text-right font-semibold">Total</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-3 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr
                  key={o.ref}
                  onClick={() => router.push(`/admin/orders/${o.ref}`)}
                  className={`cursor-pointer border-t border-slate-100 hover:bg-slate-50 ${selectedSet.has(o.ref) ? "bg-sky-50/60" : ""}`}
                >
                  <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selectedSet.has(o.ref)}
                      onChange={() => toggleOne(o.ref)}
                      aria-label={`Select order ${o.ref}`}
                      className="h-4 w-4 accent-navy"
                    />
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 font-semibold text-forge">
                    {o.ref}
                    {o.isSample && <SampleBadge />}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-slate-600">{new Date(o.date).toLocaleDateString()}</td>
                  <td className="max-w-44 px-3 py-3">
                    <span className="block truncate font-medium text-slate-800" title={o.name}>{o.name}</span>
                    <span className="block max-w-40 truncate text-xs text-slate-400" title={o.email}>{o.email}</span>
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
                  <td className="px-3 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1.5">
                      {isUnpaid(o) ? (
                        <button
                          type="button"
                          title={`Copy payment link for ${o.ref}`}
                          aria-label={`Copy payment link for ${o.ref}`}
                          onClick={() => void copyPayLink(o)}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-navy hover:text-navy"
                        >
                          <AdminIcon name="link" className="h-3.5 w-3.5" />
                          {copiedRef === o.ref ? "Copied" : "Copy link"}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-green-700">
                          <AdminIcon name="check" className="h-3.5 w-3.5" /> Paid
                        </span>
                      )}
                      <button
                        type="button"
                        title={`Actions for ${o.ref}`}
                        aria-label={`Actions for ${o.ref}`}
                        aria-haspopup="menu"
                        aria-expanded={menu?.ref === o.ref}
                        onClick={(e) => openMenu(e, o.ref)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-lg font-bold leading-none text-slate-700 hover:border-navy hover:text-navy"
                      >
                        ⋮
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-slate-500">
                    {orders.length === 0
                      ? "No orders yet — place an order through checkout, or create one here in the admin."
                      : "No orders match this search or filter."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </AdminCard>

      {/* Per-order actions menu — fixed-position so the table's overflow never clips it. */}
      {menu && menuOrder && (
        <>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMenu(null)}
            className="fixed inset-0 z-40 cursor-default bg-transparent"
          />
          <div
            role="menu"
            style={{ top: menu.top, left: menu.left }}
            className="fixed z-50 w-56 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg"
          >
            <p className="border-b border-slate-100 px-3.5 py-2 text-xs font-bold uppercase tracking-wide text-slate-400">
              {menuOrder.ref} · {moneyOf(menuOrder.total)}
            </p>
            <button type="button" role="menuitem" onClick={() => { setMenu(null); router.push(`/admin/orders/${menuOrder.ref}`); }} className="block w-full px-3.5 py-2 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50">
              View order
            </button>
            <button type="button" role="menuitem" onClick={() => { setMenu(null); router.push(`/admin/orders/${menuOrder.ref}/edit`); }} className="block w-full px-3.5 py-2 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Edit order
            </button>
            <button type="button" role="menuitem" onClick={() => { setMenu(null); router.push(`/admin/orders/${menuOrder.ref}/invoice`); }} className="block w-full px-3.5 py-2 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Download invoice
            </button>
            <button type="button" role="menuitem" onClick={() => { setMenu(null); router.push(`/admin/orders/${menuOrder.ref}/quotation`); }} className="block w-full px-3.5 py-2 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Download quotation
            </button>
            {isUnpaid(menuOrder) && (
              <button type="button" role="menuitem" onClick={() => { void copyPayLink(menuOrder); setMenu(null); }} className="block w-full px-3.5 py-2 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50">
                Copy payment link
              </button>
            )}
            <p className="mt-1 border-t border-slate-100 px-3.5 pb-1 pt-2 text-xs font-bold uppercase tracking-wide text-slate-400">
              Change status
            </p>
            <div className="grid grid-cols-2 gap-1 px-2 pb-2">
              {ORDER_STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="menuitem"
                  disabled={s === menuOrder.status}
                  onClick={() => {
                    if (s === "Cancelled" && !window.confirm(`Cancel order ${menuOrder.ref}?`)) return;
                    changeOneStatus(menuOrder.ref, s);
                  }}
                  className={`rounded-lg px-2 py-1.5 text-left text-xs font-semibold ${
                    s === menuOrder.status
                      ? "bg-slate-100 text-slate-400"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
