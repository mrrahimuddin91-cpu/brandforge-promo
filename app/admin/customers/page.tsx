"use client";

import { useEffect, useState } from "react";
import { loadOrders, moneyOf, type Order } from "@/lib/admin";
import { AdminPageHeader } from "@/components/admin/AdminUI";
import { fetchMongoCustomers, type CustomerRow } from "@/lib/storeApi";

export default function AdminCustomers() {
  const [orders] = useState<Order[]>(() => loadOrders());
  const [mongoCustomers, setMongoCustomers] = useState<CustomerRow[] | null>(null);

  // v8.5: customers also live in MongoDB (maintained from orders) —
  // fetch them after mount. Without MongoDB, derive them from the
  // browser orders exactly as before.
  useEffect(() => {
    let cancelled = false;
    void fetchMongoCustomers().then((rows) => {
      if (!cancelled && rows) setMongoCustomers(rows);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (mongoCustomers) {
    return (
      <div>
        <AdminPageHeader
          title="Customers"
          subtitle="From orders in the store database. There is no separate customer signup — a customer appears here after their first order."
        />
        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="bg-slate-50">
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Total spent</th>
                <th className="px-4 py-3">Last order</th>
              </tr>
            </thead>
            <tbody>
              {mongoCustomers.map((c) => (
                <tr key={c.email} className="border-t border-slate-200">
                  <td className="px-4 py-3 font-bold">
                    {c.name}
                    {c.isSample && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">SAMPLE</span>}
                    <br /><span className="font-normal text-slate-500">{c.email}</span>
                  </td>
                  <td className="px-4 py-3">{c.company || "—"}</td>
                  <td className="px-4 py-3">{c.orderCount}</td>
                  <td className="px-4 py-3 font-bold">{moneyOf(c.totalSpent)}</td>
                  <td className="px-4 py-3">{new Date(c.lastOrder).toLocaleDateString()}</td>
                </tr>
              ))}
              {mongoCustomers.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-500">No customers yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  const byEmail = new Map<string, CustomerRow>();
  for (const o of orders) {
    const key = o.email.toLowerCase();
    const existing = byEmail.get(key);
    if (existing) {
      existing.orderCount += 1;
      existing.totalSpent += o.total;
      if (o.date > existing.lastOrder) existing.lastOrder = o.date;
      existing.isSample = existing.isSample && !!o.isSample;
    } else {
      byEmail.set(key, {
        name: o.name,
        email: o.email,
        company: o.company,
        phone: o.phone ?? "",
        orderCount: 1,
        totalSpent: o.total,
        lastOrder: o.date,
        firstOrder: o.date,
        isSample: !!o.isSample,
      });
    }
  }
  const customers = [...byEmail.values()].sort((a, b) => b.totalSpent - a.totalSpent);

  return (
    <div>
      <AdminPageHeader
        title="Customers"
        subtitle="Derived from orders placed through checkout. There is no separate customer signup — a customer appears here after their first order."
      />
      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="bg-slate-50">
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Company</th>
              <th className="px-4 py-3">Orders</th>
              <th className="px-4 py-3">Total spent</th>
              <th className="px-4 py-3">Last order</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.email} className="border-t border-slate-200">
                <td className="px-4 py-3 font-bold">
                  {c.name}
                  {c.isSample && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">SAMPLE</span>}
                  <br /><span className="font-normal text-slate-500">{c.email}</span>
                </td>
                <td className="px-4 py-3">{c.company || "—"}</td>
                <td className="px-4 py-3">{c.orderCount}</td>
                <td className="px-4 py-3 font-bold">{moneyOf(c.totalSpent)}</td>
                <td className="px-4 py-3">{new Date(c.lastOrder).toLocaleDateString()}</td>
              </tr>
            ))}
            {customers.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-500">No customers yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
