"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { loadOrders, type Order } from "@/lib/admin";
import { fetchMongoOrder } from "@/lib/storeApi";
import OrderDocument from "@/components/admin/OrderDocument";
import { AdminButton, AdminCard, AdminEmptyState, AdminPageHeader } from "@/components/admin/AdminUI";

// Printable invoice for one order (v7.2): /admin/orders/BF-xxxxxx/invoice.
// Print / Save as PDF uses window.print — the print CSS in globals.css
// hides the admin sidebar, top bar and this toolbar, one invoice per page.
export default function AdminOrderInvoice() {
  const params = useParams<{ ref: string }>();
  const ref = params.ref;
  const [order, setOrder] = useState<Order | null>(() => loadOrders().find((o) => o.ref === ref) ?? null);

  // v8.5: the order may live only in MongoDB (placed on another device).
  useEffect(() => {
    if (order) return;
    let cancelled = false;
    void fetchMongoOrder(ref).then((mongo) => {
      if (!cancelled && mongo) setOrder(mongo);
    });
    return () => {
      cancelled = true;
    };
  }, [order, ref]);

  if (!order) {
    return (
      <div>
        <AdminPageHeader title="Invoice not found" subtitle={`There is no order ${ref} in the store database or in this browser.`} />
        <AdminCard className="mt-6">
          <AdminEmptyState
            title={`Order ${ref} not found`}
            body="It may have been deleted, or it was placed in a different browser before the database switch."
            action={<AdminButton href="/admin/orders">Back to orders</AdminButton>}
          />
        </AdminCard>
      </div>
    );
  }

  return (
    <div>
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/admin/orders/${order.ref}`} className="text-sm font-semibold text-forge hover:underline">
          ← Back to order {order.ref}
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
        >
          Print / Save as PDF
        </button>
      </div>
      <OrderDocument order={order} kind="invoice" />
    </div>
  );
}
