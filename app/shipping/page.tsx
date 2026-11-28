export const metadata = { title: "Shipping — BrandForge Promo" };

export default function ShippingPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-3xl font-black text-navy sm:text-4xl">Shipping</h1>
      <div className="mt-6 space-y-4 leading-relaxed text-slate-700">
        <p><strong>Where we ship.</strong> We ship to all 50 US states, to physical street addresses only (no PO boxes).</p>
        <p><strong>Cost.</strong> Shipping is free on orders over $99. Orders under $99 ship for a flat $9.99 in this version. Final shipping is confirmed at checkout.</p>
        <p><strong>Timing.</strong> Production time and shipping time are counted separately, in business days, from the day you approve your proof. Lanyards typically take 1–4 business days in production; other products take longer. Your estimated in-hand date is shown at checkout.</p>
        <p><strong>Proof approval matters.</strong> If you approve your proof late, your delivery date moves back by the same amount. Standard orders go into production 48 hours after the proof is sent if we hear nothing; rush orders move faster, so check your inbox (and spam folder) right after ordering.</p>
        <p><strong>Tracking.</strong> You will be emailed a tracking number as soon as your order ships.</p>
        <p><strong>Address changes.</strong> Tell us before your order ships. Changes after shipping may not be possible, and re-routing a package in transit can add fees.</p>
        <p><strong>International orders.</strong> We currently focus on US delivery. International customers are responsible for any customs and duty fees in their country.</p>
      </div>
    </div>
  );
}
