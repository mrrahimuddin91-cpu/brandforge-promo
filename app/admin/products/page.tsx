"use client";

import { useState } from "react";
import { LANYARDS, money } from "@/lib/data";
import {
  loadProductOverrides,
  saveProductOverrides,
  type ProductOverride,
} from "@/lib/admin";

export default function AdminProducts() {
  const [overrides, setOverrides] = useState<Record<string, ProductOverride>>(() => loadProductOverrides());
  const [saved, setSaved] = useState(false);

  function setOv(slug: string, patch: ProductOverride) {
    setOverrides((prev) => ({ ...prev, [slug]: { ...prev[slug], ...patch } }));
    setSaved(false);
  }

  function save() {
    saveProductOverrides(overrides);
    setSaved(true);
  }

  function resetAll() {
    saveProductOverrides({});
    setOverrides({});
    setSaved(true);
  }

  return (
    <div>
      <h1 className="text-2xl font-black text-navy">Products</h1>
      <p className="mt-1 text-slate-600">
        Edit the 8 live lanyards. Edits apply to the storefront in this browser
        in v1 — the code file <code>lib/data.ts</code> is the source of truth
        until Medusa. Reload a product page after saving to see the change.
      </p>

      <div className="mt-6 space-y-4">
        {LANYARDS.map((p) => {
          const ov = overrides[p.slug] ?? {};
          const fromPrice = ov.fromPrice ?? p.fromPrice;
          const minQty = ov.minQty ?? p.minQty;
          const active = ov.active ?? true;
          return (
            <div key={p.slug} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-black text-navy">{p.name}</p>
                  <p className="text-sm text-slate-500">SKU {p.sku} · {p.material}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                  {active ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <label className="text-sm font-bold text-navy">
                  From price ($ each)
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={fromPrice}
                    onChange={(e) => setOv(p.slug, { fromPrice: Number(e.target.value) || 0 })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal"
                  />
                  <span className="text-xs font-normal text-slate-500">Code value: {money(p.fromPrice)}</span>
                </label>
                <label className="text-sm font-bold text-navy">
                  Minimum quantity
                  <input
                    type="number"
                    step="1"
                    min="1"
                    value={minQty}
                    onChange={(e) => setOv(p.slug, { minQty: Math.max(1, Number(e.target.value) || 1) })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal"
                  />
                  <span className="text-xs font-normal text-slate-500">Code value: {p.minQty}</span>
                </label>
                <label className="flex items-end gap-2 pb-1 text-sm font-bold text-navy">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setOv(p.slug, { active: e.target.checked })}
                    className="h-5 w-5"
                  />
                  Active on storefront
                </label>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" onClick={save} className="rounded-lg bg-forge px-6 py-3 font-bold text-white hover:bg-orange-600">
          Save product edits
        </button>
        <button type="button" onClick={resetAll} className="rounded-lg border border-slate-300 px-6 py-3 font-bold text-navy hover:border-navy">
          Reset all to code values
        </button>
        {saved && <span className="text-sm font-bold text-green-700">Saved — edits apply in this browser.</span>}
      </div>
    </div>
  );
}
