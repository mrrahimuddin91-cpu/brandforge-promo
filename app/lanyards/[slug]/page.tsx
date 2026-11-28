import Link from "next/link";
import { notFound } from "next/navigation";
import { LANYARDS, getLanyard, money } from "@/lib/data";
import Configurator from "@/components/Configurator";
import ProductCard from "@/components/ProductCard";

export function generateStaticParams() {
  return LANYARDS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/lanyards/[slug]">) {
  const { slug } = await params;
  const product = getLanyard(slug);
  if (!product) return { title: "Product not found — BrandForge Promo" };
  return {
    title: `${product.name} — BrandForge Promo`,
    description: `${product.description} From ${money(product.fromPrice)} each, minimum ${product.minQty}.`,
  };
}

export default async function ProductPage({ params }: PageProps<"/lanyards/[slug]">) {
  const { slug } = await params;
  const product = getLanyard(slug);
  if (!product) notFound();

  const others = LANYARDS.filter((p) => p.slug !== product.slug).slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <p className="text-sm text-slate-500">
        <Link href="/" className="hover:text-forge">Home</Link> ·{" "}
        <Link href="/lanyards" className="hover:text-forge">Lanyards</Link> · {product.name}
      </p>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-navy sm:text-4xl">{product.name}</h1>
          <p className="mt-2 text-slate-600">
            SKU {product.sku} · Minimum {product.minQty} · From {money(product.fromPrice)} each
          </p>
        </div>
        <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-bold text-green-700">In stock — made to order</span>
      </div>

      <p className="mt-4 max-w-3xl text-lg text-slate-700">{product.description}</p>
      <p className="mt-2 text-sm text-slate-600">Best for: {product.bestFor.join(" · ")}</p>

      <div className="mt-8">
        <Configurator product={product} />
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="text-xl font-black text-navy">Specifications</h2>
          <dl className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200">
            <div className="flex justify-between px-4 py-3"><dt className="font-semibold">SKU</dt><dd>{product.sku}</dd></div>
            <div className="flex justify-between px-4 py-3"><dt className="font-semibold">Material</dt><dd className="text-right">{product.material}</dd></div>
            <div className="flex justify-between px-4 py-3"><dt className="font-semibold">Print method</dt><dd className="text-right">{product.printMethod}</dd></div>
            <div className="flex justify-between px-4 py-3"><dt className="font-semibold">Lengths</dt><dd>30, 36, 42, 48 in</dd></div>
            <div className="flex justify-between px-4 py-3"><dt className="font-semibold">Widths</dt><dd>5/8&quot;, 3/4&quot;, 1&quot;</dd></div>
            <div className="flex justify-between px-4 py-3"><dt className="font-semibold">Minimum quantity</dt><dd>{product.minQty}</dd></div>
          </dl>
        </div>
        <div>
          <h2 className="text-xl font-black text-navy">Tier pricing (launch pricing)</h2>
          <table className="mt-4 w-full overflow-hidden rounded-xl border border-slate-200 text-sm">
            <thead>
              <tr className="bg-slate-50 text-left">
                <th className="px-4 py-3">Quantity</th>
                <th className="px-4 py-3">Price each</th>
              </tr>
            </thead>
            <tbody>
              {product.tiers.map((t) => (
                <tr key={t.qty} className="border-t border-slate-200">
                  <td className="px-4 py-2.5 font-semibold">{t.qty}+</td>
                  <td className="px-4 py-2.5">{money(t.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-slate-500">
            Width and attachment upgrades add a small amount per piece, shown live in the configurator above.
          </p>
        </div>
      </div>

      <section className="mt-12">
        <h2 className="text-xl font-black text-navy">You may also like</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {others.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
