"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  clearSampleOrders,
  loadOrders,
  loadManagedProducts,
  moneyOf,
  ordersAreSamples,
  type Order,
} from "@/lib/admin";
import { buildPayLink } from "@/lib/payLink";
import { fetchMongoOrders, mergeMongoOrders } from "@/lib/storeApi";
import {
  AdminButton,
  AdminCard,
  AdminCardHeader,
  AdminEmptyState,
  AdminIcon,
  AdminPageHeader,
  PaymentPill,
  SampleBadge,
  StatusPill,
  type IconName,
} from "@/components/admin/AdminUI";

function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function StatCard({ icon, label, value, context }: { icon: IconName; label: string; value: string; context: string }) {
  return (
    <AdminCard className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-500">{label}</p>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
          <AdminIcon name={icon} className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-2 text-[28px] font-extrabold leading-none tracking-tight text-slate-900 tabular-nums">{value}</p>
      <p className="mt-2 text-xs text-slate-500">{context}</p>
    </AdminCard>
  );
}

export default function AdminDashboard() {
  const [orders, setOrders] = useState<Order[]>(() => loadOrders());
  const [samples, setSamples] = useState(() => ordersAreSamples());
  const [copiedRef, setCopiedRef] = useState<string | null>(null);

  // v8.5: orders also live in MongoDB — fetch and merge them in, so the
  // KPIs, chart and recent orders cover orders placed on any device.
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

  const realOrders = useMemo(() => orders.filter((o) => !o.isSample), [orders]);
  const sampleOrders = useMemo(() => orders.filter((o) => o.isSample), [orders]);

  const paidOrders = realOrders.filter((o) => o.paymentStatus === "paid");
  const paidRevenue = paidOrders.reduce((s, o) => s + o.total, 0);
  const unpaidOrders = realOrders.filter((o) => o.paymentStatus !== "paid");
  const unpaidAmount = unpaidOrders.reduce((s, o) => s + o.total, 0);
  const avgOrderValue = realOrders.length > 0
    ? realOrders.reduce((s, o) => s + o.total, 0) / realOrders.length
    : 0;

  const recent = useMemo(
    () => [...orders].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8),
    [orders],
  );

  // Revenue per day for the last 14 days, from REAL orders only.
  const chart = useMemo(() => {
    const days: { key: string; label: string; revenue: number; count: number }[] = [];
    const now = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      days.push({
        key: dayKey(d),
        label: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        revenue: 0,
        count: 0,
      });
    }
    const byDay = new Map(days.map((d) => [d.key, d]));
    for (const o of realOrders) {
      const row = byDay.get(dayKey(new Date(o.date)));
      if (row) {
        row.revenue += o.total;
        row.count += 1;
      }
    }
    return days;
  }, [realOrders]);
  const chartMax = Math.max(...chart.map((d) => d.revenue), 0);
  const chartTotal = chart.reduce((s, d) => s + d.revenue, 0);

  // Top products by revenue, from REAL orders only.
  const topProducts = useMemo(() => {
    const byName = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const o of realOrders) {
      for (const item of o.items) {
        const row = byName.get(item.productName) ?? { name: item.productName, qty: 0, revenue: 0 };
        row.qty += item.qty;
        row.revenue += item.unitPrice * item.qty;
        byName.set(item.productName, row);
      }
    }
    return [...byName.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  }, [realOrders]);

  const needsProof = realOrders.filter((o) => o.status === "New");
  const needsPayLink = unpaidOrders.filter((o) => o.paymentMethod !== "stripe" || o.paymentStatus !== "pending");
  const awaitingPayment = realOrders.filter((o) => o.paymentStatus === "pending");
  const latestUnpaid = unpaidOrders
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))[0] ?? null;

  const products = useMemo(() => loadManagedProducts(), []);

  async function copyLatestPayLink() {
    if (!latestUnpaid) return;
    try {
      await navigator.clipboard.writeText(buildPayLink(latestUnpaid));
      setCopiedRef(latestUnpaid.ref);
      window.setTimeout(() => setCopiedRef(null), 2500);
    } catch {
      setCopiedRef(null);
    }
  }

  function clearSamples() {
    clearSampleOrders();
    setOrders(loadOrders());
    setSamples(ordersAreSamples());
  }

  return (
    <div>
      <AdminPageHeader
        title="Dashboard"
        subtitle={samples
          ? "Showing 3 labelled sample orders — place a real order through checkout and it will appear here. Sample orders are never counted as revenue."
          : "Orders placed through the store checkout appear here."}
        actions={samples && orders.length > 0 ? (
          <AdminButton variant="secondary" onClick={clearSamples}>Clear sample orders</AdminButton>
        ) : undefined}
      />

      {/* KPI cards — all from real orders in this browser. */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon="money" label="Revenue (paid)" value={moneyOf(paidRevenue)} context={`${paidOrders.length} paid order${paidOrders.length === 1 ? "" : "s"} · all time`} />
        <StatCard icon="orders" label="Orders" value={String(realOrders.length)} context={`${realOrders.length} real · ${sampleOrders.length} sample (excluded)`} />
        <StatCard icon="clock" label="Unpaid (Pay Later)" value={moneyOf(unpaidAmount)} context={`${unpaidOrders.length} order${unpaidOrders.length === 1 ? "" : "s"} waiting for payment`} />
        <StatCard icon="chart" label="Average order value" value={moneyOf(avgOrderValue)} context={realOrders.length > 0 ? "Across all real orders · all time" : "No real orders yet"} />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        {/* Revenue chart — last 14 days, real orders only. */}
        <AdminCard className="xl:col-span-2">
          <AdminCardHeader title="Revenue — last 14 days" subtitle="Real orders only · all time total in this period" />
          <div className="px-5 py-5">
            {chartTotal === 0 ? (
              <AdminEmptyState
                title="No sales in the last 14 days"
                body="Revenue bars will appear here once real orders are placed. Sample orders are not shown."
              />
            ) : (
              <>
                <div className="flex h-36 items-end gap-1.5" role="img" aria-label={`Revenue over the last 14 days, ${moneyOf(chartTotal)} in total`}>
                  {chart.map((d) => (
                    <div key={d.key} className="group flex h-full flex-1 flex-col items-center justify-end" title={`${d.label}: ${moneyOf(d.revenue)} · ${d.count} order${d.count === 1 ? "" : "s"}`}>
                      <span className="mb-1 hidden text-[10px] font-semibold text-slate-500 group-hover:block">{d.revenue > 0 ? moneyOf(d.revenue) : ""}</span>
                      <div
                        className={`w-full max-w-8 rounded-t ${d.revenue > 0 ? "bg-navy" : "bg-slate-100"}`}
                        style={{ height: `${d.revenue > 0 ? Math.max(6, (d.revenue / chartMax) * 100) : 4}%` }}
                      />
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex justify-between text-[11px] text-slate-400">
                  <span>{chart[0].label}</span>
                  <span>{chart[7].label}</span>
                  <span>{chart[13].label}</span>
                </div>
                <p className="mt-3 text-sm text-slate-500">
                  {moneyOf(chartTotal)} in the last 14 days · {chart.reduce((s, d) => s + d.count, 0)} orders
                </p>
              </>
            )}
          </div>
        </AdminCard>

        {/* Needs attention — real orders only. */}
        <AdminCard>
          <AdminCardHeader title="Needs attention" subtitle="Things to do next, from real orders" />
          <div className="space-y-3 px-5 py-4">
            {needsProof.length === 0 && needsPayLink.length === 0 && awaitingPayment.length === 0 ? (
              <p className="text-sm text-slate-500">Nothing needs attention right now.</p>
            ) : (
              <>
                {needsProof.length > 0 && (
                  <Link href="/admin/proofs" className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 hover:border-navy">
                    <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-800">
                      <AdminIcon name="proofs" className="h-4 w-4 text-slate-400" /> Proofs to send
                    </span>
                    <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-800">{needsProof.length}</span>
                  </Link>
                )}
                {needsPayLink.length > 0 && (
                  <Link href="/admin/orders" className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 hover:border-navy">
                    <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-800">
                      <AdminIcon name="link" className="h-4 w-4 text-slate-400" /> Payment links to send
                    </span>
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">{needsPayLink.length}</span>
                  </Link>
                )}
                {awaitingPayment.length > 0 && (
                  <Link href="/admin/orders" className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 hover:border-navy">
                    <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-800">
                      <AdminIcon name="clock" className="h-4 w-4 text-slate-400" /> Awaiting Stripe payment
                    </span>
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">{awaitingPayment.length}</span>
                  </Link>
                )}
              </>
            )}
            {samples && sampleOrders.length > 0 && (
              <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
                {sampleOrders.length} sample order{sampleOrders.length === 1 ? " is" : "s are"} shown for
                demonstration. They are labelled SAMPLE and excluded from every number above.
              </p>
            )}
          </div>
        </AdminCard>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        {/* Recent orders */}
        <AdminCard className="xl:col-span-2">
          <AdminCardHeader
            title="Recent orders"
            subtitle="Latest orders in this browser"
            action={<Link href="/admin/orders" className="text-sm font-semibold text-forge">View all →</Link>}
          />
          {recent.length === 0 ? (
            <AdminEmptyState
              title="No orders yet"
              body="Place an order through the store checkout and it will appear here, with its payment link and proof status."
              action={<AdminButton href="/lanyards">Browse lanyards</AdminButton>}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                    <th className="px-5 py-3 font-semibold">Order</th>
                    <th className="px-4 py-3 font-semibold">Customer</th>
                    <th className="px-4 py-3 text-right font-semibold">Total</th>
                    <th className="px-4 py-3 font-semibold">Payment</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((o) => (
                    <tr key={o.ref} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="whitespace-nowrap px-5 py-3 font-semibold text-forge">
                        <Link href={`/admin/orders/${o.ref}`}>{o.ref}</Link>
                        {o.isSample && <SampleBadge />}
                      </td>
                      <td className="px-4 py-3">
                        <span className="block font-medium text-slate-800">{o.name}</span>
                        <span className="block max-w-44 truncate text-xs text-slate-400" title={o.email}>{o.email}</span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900 tabular-nums">{moneyOf(o.total)}</td>
                      <td className="px-4 py-3">
                        <PaymentPill paid={o.paymentStatus === "paid"} label={o.paymentStatus === "paid" ? "Paid" : o.paymentMethod === "stripe" ? "Awaiting payment" : "Pay Later · Unpaid"} />
                      </td>
                      <td className="px-4 py-3"><StatusPill status={o.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminCard>

        <div className="space-y-4">
          {/* Top products */}
          <AdminCard>
            <AdminCardHeader title="Top products" subtitle="By revenue from real orders" />
            <div className="px-5 py-4">
              {topProducts.length === 0 ? (
                <AdminEmptyState
                  title="No sales yet"
                  body="Your bestselling products will appear here once real orders come in."
                />
              ) : (
                <ol className="space-y-3">
                  {topProducts.map((p, i) => (
                    <li key={p.name} className="flex items-center gap-3 text-sm">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500">{i + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-slate-800">{p.name}</span>
                        <span className="text-xs text-slate-400">{p.qty} pcs sold</span>
                      </span>
                      <span className="font-semibold text-slate-900 tabular-nums">{moneyOf(p.revenue)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </AdminCard>

          {/* Quick actions */}
          <AdminCard>
            <AdminCardHeader title="Quick actions" subtitle="The things you do most" />
            <div className="grid grid-cols-2 gap-2 px-5 py-4">
              <AdminButton href="/admin/products/new" variant="secondary"><AdminIcon name="plus" className="h-4 w-4" /> Add product</AdminButton>
              <AdminButton href="/admin/orders" variant="secondary"><AdminIcon name="orders" className="h-4 w-4" /> View orders</AdminButton>
              <AdminButton href="/admin/delivery" variant="secondary"><AdminIcon name="delivery" className="h-4 w-4" /> Delivery options</AdminButton>
              <AdminButton href="/admin/settings" variant="secondary"><AdminIcon name="settings" className="h-4 w-4" /> Settings</AdminButton>
              <button
                type="button"
                onClick={() => void copyLatestPayLink()}
                disabled={!latestUnpaid}
                className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <AdminIcon name="link" className="h-4 w-4" />
                {latestUnpaid
                  ? copiedRef === latestUnpaid.ref
                    ? `✓ Payment link copied — ${latestUnpaid.ref}`
                    : `Copy payment link — ${latestUnpaid.ref} (${moneyOf(latestUnpaid.total)})`
                  : "No unpaid order to copy a link for"}
              </button>
            </div>
            <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
              {products.length} products in the catalogue · {products.filter((p) => p.status === "Active").length} active
            </p>
          </AdminCard>
        </div>
      </div>
    </div>
  );
}
