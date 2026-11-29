"use client";

// Edit order (v7.4): /admin/orders/[ref]/edit — the same form as
// Create, pre-filled from the existing order. The ref and original
// order date never change; saving updates the order in place and
// returns to its detail page.
import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { loadOrders, type Order } from "@/lib/admin";
import OrderForm from "@/components/admin/OrderForm";
import {
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminPageHeader,
} from "@/components/admin/AdminUI";

export default function EditOrderPage() {
  const params = useParams<{ ref: string }>();
  const ref = params.ref;
  const [order] = useState<Order | null>(() => loadOrders().find((o) => o.ref === ref) ?? null);

  if (!order) {
    return (
      <div>
        <Link href="/admin/orders" className="text-sm font-semibold text-forge hover:underline">
          ← Back to orders
        </Link>
        <div className="mt-4">
          <AdminPageHeader
            title="Order not found"
            subtitle={`There is no order ${ref} in this browser. Orders live in the browser where they were placed until the Medusa backend arrives.`}
          />
        </div>
        <AdminCard className="mt-6">
          <AdminEmptyState
            title={`Order ${ref} not found`}
            body="It may have been deleted, or it was placed in a different browser. Orders are saved in this browser only."
            action={<AdminButton href="/admin/orders">Back to orders</AdminButton>}
          />
        </AdminCard>
      </div>
    );
  }

  return <OrderForm mode="edit" initial={order} />;
}
