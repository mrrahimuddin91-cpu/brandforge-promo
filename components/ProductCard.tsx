"use client";

import { useState } from "react";
import Link from "next/link";
import type { LanyardProduct } from "@/lib/data";
import { money } from "@/lib/data";
import { loadProductOverrides, withOverride } from "@/lib/admin";
import LanyardArt from "./LanyardArt";

export default function ProductCard({ product }: { product: LanyardProduct }) {
  // Lazy initialisers apply the admin override once; on the server there
  // is no override, so the server render matches the first client render.
  const [effective] = useState<LanyardProduct>(
    () => withOverride(product, loadProductOverrides()[product.slug]),
  );
  const [inactive] = useState(
    () => loadProductOverrides()[product.slug]?.active === false,
  );

  const body = (
    <>
      <LanyardArt colour={effective.colour} label={effective.name} className="h-44 w-full object-cover" />
      <div className="p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
          SKU {effective.sku} · Min. {effective.minQty}
        </p>
        <h3 className="mt-1 font-bold text-navy group-hover:text-forge">{effective.name}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-slate-600">{effective.description}</p>
        <p className="mt-3 text-lg font-black text-navy">
          {money(effective.fromPrice)} <span className="text-sm font-semibold text-slate-500">/ each</span>
        </p>
        <p className="text-xs text-slate-500">Price falls as quantity rises — see tier table on the product page.</p>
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
      href={`/lanyards/${effective.slug}`}
      className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
    >
      {body}
    </Link>
  );
}
