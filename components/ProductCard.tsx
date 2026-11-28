import Link from "next/link";
import type { LanyardProduct } from "@/lib/data";
import { money } from "@/lib/data";
import LanyardArt from "./LanyardArt";

export default function ProductCard({ product }: { product: LanyardProduct }) {
  return (
    <Link
      href={`/lanyards/${product.slug}`}
      className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
    >
      <LanyardArt colour={product.colour} label={product.name} className="h-44 w-full object-cover" />
      <div className="p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
          SKU {product.sku} · Min. {product.minQty}
        </p>
        <h3 className="mt-1 font-bold text-navy group-hover:text-forge">{product.name}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-slate-600">{product.description}</p>
        <p className="mt-3 text-lg font-black text-navy">
          {money(product.fromPrice)} <span className="text-sm font-semibold text-slate-500">/ each</span>
        </p>
        <p className="text-xs text-slate-500">Price falls as quantity rises — see tier table on the product page.</p>
      </div>
    </Link>
  );
}
