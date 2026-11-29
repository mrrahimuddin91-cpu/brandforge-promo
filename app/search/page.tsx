"use client";

import { Suspense, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { money } from "@/lib/data";
import { activeProducts, useManagedProducts } from "@/components/StorefrontProducts";
import ProductCard from "@/components/ProductCard";

function SearchResults() {
  const params = useSearchParams();
  const q = (params.get("q") ?? "").trim();
  const products = useManagedProducts();
  const results = useMemo(() => {
    if (!q) return [];
    const needle = q.toLowerCase();
    return activeProducts(products).filter((p) =>
      [p.name, p.shortName, p.description, p.category, p.sku, p.material, p.printMethod, ...p.bestFor]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }, [q, products]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-black text-navy">
        {q ? `Results for “${q}”` : "Search products"}
      </h1>
      {q && (
        <p className="mt-2 text-slate-600">
          {results.length} {results.length === 1 ? "product" : "products"} found. Every
          price below is shown with its quantity and minimum order.
        </p>
      )}
      {q && results.length > 0 && (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {results.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
      {q && results.length === 0 && (
        <div className="mt-8 rounded-xl border border-slate-200 p-6">
          <p className="text-slate-700">
            No live product matches “{q}” yet. 88 products across 13 categories
            are live now — try a different word, or browse the categories on the homepage.
          </p>
          <p className="mt-2 text-slate-600">
            Try “lanyard”, “woven” or “reflective” — or{" "}
            <Link href="/get-a-quote" className="font-bold text-forge underline">
              request a quote
            </Link>{" "}
            and we will price it for you within one business day.
          </p>
          <p className="mt-4 text-sm text-slate-500">
            Example prices: lanyards from {money(0.26)} each at 1,000+ · Min. 1
            on most styles.
          </p>
        </div>
      )}
      {!q && (
        <p className="mt-3 text-slate-600">
          Use the search box in the header — try “lanyard”, “woven” or
          “reflective”.
        </p>
      )}
      <p className="mt-8">
        <Link href="/lanyards" className="font-bold text-forge underline">
          Browse all lanyards →
        </Link>
      </p>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-10">Searching…</div>}>
      <SearchResults />
    </Suspense>
  );
}
