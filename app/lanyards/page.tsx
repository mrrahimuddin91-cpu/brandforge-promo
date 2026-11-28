import Link from "next/link";
import { LANYARDS } from "@/lib/data";
import ProductCard from "@/components/ProductCard";

export const metadata = {
  title: "Custom Lanyards — BrandForge Promo",
  description:
    "Custom lanyards printed with your logo: dye sublimation, polyester, nylon, woven, tubular, reflective and two-tone. From $0.26, minimums from 1 piece.",
};

export default function LanyardsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <p className="text-sm font-bold uppercase tracking-wide text-forge">Shop · Lanyards</p>
      <h1 className="mt-2 text-3xl font-black text-navy sm:text-4xl">Custom Lanyards</h1>
      <p className="mt-3 max-w-3xl text-lg text-slate-600">
        Lanyards for badges, conferences, schools and events. Pick a material,
        design it in the live configurator, approve a free proof — and we
        produce and ship it. Prices fall as quantity rises.
      </p>

      <div className="mt-6 grid gap-4 rounded-xl bg-slate-50 p-5 text-sm sm:grid-cols-4">
        <div><strong className="text-navy">Lengths</strong><br />30, 36, 42 or 48 in</div>
        <div><strong className="text-navy">Widths</strong><br />5/8&quot;, 3/4&quot; or 1&quot;</div>
        <div><strong className="text-navy">Attachments</strong><br />Clips, hooks, carabiners &amp; breakaways</div>
        <div><strong className="text-navy">Production</strong><br />1–4 business days after proof approval</div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {LANYARDS.map((p) => (
          <ProductCard key={p.slug} product={p} />
        ))}
      </div>

      <section className="mt-12 max-w-4xl">
        <h2 className="text-2xl font-black text-navy">Which lanyard is right for you?</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-700">
          <li><strong>Detailed, full-colour logo or photo:</strong> Dye Sublimation — unlimited colours dyed into the fabric.</li>
          <li><strong>Simple 1–2 colour logo at a low price:</strong> Polyester or Tubular — screen printed, durable and cheap at volume.</li>
          <li><strong>Polished, corporate look:</strong> Nylon — smooth, slightly glossy finish.</li>
          <li><strong>A design that lasts for years:</strong> Woven — the logo is woven in with thread, so it cannot fade or peel.</li>
          <li><strong>Safety for schools or factories:</strong> add a Breakaway attachment to any style.</li>
          <li><strong>Visibility at night:</strong> Reflective.</li>
        </ul>
        <p className="mt-6">
          Not sure? <Link href="/get-a-quote" className="font-bold text-forge underline">Get a free quote</Link> and
          tell us your event, quantity and deadline — we will recommend a style.
        </p>
      </section>
    </div>
  );
}
