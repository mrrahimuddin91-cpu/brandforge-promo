"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { loadOrders, type Order } from "@/lib/admin";
import { fetchMongoOrders, mergeMongoOrders } from "@/lib/storeApi";
import OrderDocument from "@/components/admin/OrderDocument";
import { AdminButton, AdminCard, AdminEmptyState, AdminPageHeader } from "@/components/admin/AdminUI";

// Printable quotations for several orders at once (v7.2, bulk action):
// /admin/orders/quotations?refs=BF-779471,BF-835006
// One quotation per page when printed (print CSS in globals.css).
function BulkQuotationsInner() {
  const searchParams = useSearchParams();
  const refs = (searchParams.get("refs") ?? "")
    .split(",")
    .map((r) => r.trim())
    .filter(Boolean);
  const [orders, setOrders] = useState<Order[]>(() => loadOrders());

  // v8.5: bulk documents also cover orders that live only in MongoDB.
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
  const found = refs
    .map((ref) => orders.find((o) => o.ref === ref))
    .filter((o): o is Order => Boolean(o));
  const missing = refs.filter((ref) => !orders.some((o) => o.ref === ref));

  if (refs.length === 0) {
    return (
      <div>
        <AdminPageHeader title="Quotations" subtitle="No orders selected." />
        <AdminCard className="mt-6">
          <AdminEmptyState
            title="No orders selected"
            body="Select one or more orders on the Orders page and choose “Download quotations” to print them here."
            action={<AdminButton href="/admin/orders">Back to orders</AdminButton>}
          />
        </AdminCard>
      </div>
    );
  }

  return (
    <div>
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/orders" className="text-sm font-semibold text-forge hover:underline">
          ← Back to orders
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
        >
          Print / Save as PDF ({found.length} {found.length === 1 ? "quotation" : "quotations"})
        </button>
      </div>
      {missing.length > 0 && (
        <p className="no-print mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Not found in the store database or this browser: {missing.join(", ")}. Only the {found.length} order(s) below will print.
        </p>
      )}
      <div className="space-y-6">
        {found.map((o) => (
          <OrderDocument key={o.ref} order={o} kind="quotation" />
        ))}
      </div>
    </div>
  );
}

export default function BulkQuotations() {
  return (
    <Suspense fallback={<div className="py-16 text-slate-500">Loading quotations…</div>}>
      <BulkQuotationsInner />
    </Suspense>
  );
}
