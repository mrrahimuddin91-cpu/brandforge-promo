import { Suspense } from "react";
import PayOrder from "@/components/PayOrder";

// Payment links carry the order in the URL (`?o=…`), so there is no
// seeded order to prerender — this route renders on demand.
export const instant = false;

export default function PayOrderPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-2xl px-4 py-16 text-center text-slate-500">Loading your order…</div>}>
      <PayOrder />
    </Suspense>
  );
}
