"use client";

import Link from "next/link";
import { money } from "@/lib/data";
import { productUrl, type ManagedProduct } from "@/lib/admin";
import LanyardArt from "./LanyardArt";

export default function ProductCard({ product }: { product: ManagedProduct }) {
  const inactive = product.status !== "Active";
  const href = productUrl(product);

  const body = (
    <>
      {product.imageDataUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={product.imageDataUrl} alt={product.name} className="h-44 w-full object-cover" />
      ) : (
        <LanyardArt colour={product.colour} label={product.name} className="h-44 w-full object-cover" />
      )}
      <div className="p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
          SKU {product.sku} · Min. {product.minQty}
        </p>
        <h3 className="mt-1 font-bold text-navy group-hover:text-forge">{product.name}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-slate-600">
          {product.shortDescription || product.description}
        </p>
        <p className="mt-3 text-lg font-black text-navy">
          {product.compareAtPrice && product.compareAtPrice > product.fromPrice && (
            <span className="mr-2 text-sm font-semibold text-slate-400 line-through">
              {money(product.compareAtPrice)}
            </span>
          )}
          {money(product.fromPrice)} <span className="text-sm font-semibold text-slate-500">/ each</span>
        </p>
        {/* Research §4/§8: never a from-price without its quantity. */}
        <p className="text-xs font-semibold text-slate-600">
          From {money(product.fromPrice)} each at{" "}
          {Math.max(...product.tiers.map((t) => t.qty)).toLocaleString()}+
        </p>
        <p className="text-xs text-slate-500">Price falls as quantity rises — see tier table on the product page.</p>
        {product.badge && (
          <p className="mt-2 inline-block rounded bg-amber-100 px-2 py-1 text-xs font-bold text-amber-800">
            {product.badge}
          </p>
        )}
        {inactive && (
          <p className="mt-2 inline-block rounded bg-red-100 px-2 py-1 text-xs font-bold text-red-700">
            Currently unavailable
          </p>
        )}
      </div>
    </>
  );

  if (inactive) {
    return (
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white opacity-70 shadow-sm">
        {body}
      </div>
    );
  }

  return (
    <Link
      href={href}
      className="group cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
    >
      {body}
    </Link>
  );
}
