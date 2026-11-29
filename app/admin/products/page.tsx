"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { money } from "@/lib/data";
import {
  PRODUCT_CATEGORIES,
  deleteManagedProduct,
  duplicateManagedProduct,
  loadManagedProducts,
  productUrl,
  resetManagedProducts,
  type ManagedProduct,
} from "@/lib/admin";
import LanyardArt from "@/components/LanyardArt";
import { AdminPageHeader } from "@/components/admin/AdminUI";

export default function AdminProducts() {
  const [products, setProducts] = useState<ManagedProduct[]>(() => loadManagedProducts());
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("All");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [notice, setNotice] = useState("");

  // Top-bar search in the admin shell dispatches this event.
  useEffect(() => {
    function onSearch(e: Event) {
      setSearch((e as CustomEvent<string>).detail ?? "");
    }
    window.addEventListener("brandforge-admin-search", onSearch as EventListener);
    return () => window.removeEventListener("brandforge-admin-search", onSearch as EventListener);
  }, []);

  const filtered = useMemo(
    () =>
      [...products]
        .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
        .filter((p) => (category === "All" ? true : p.category === category))
        .filter((p) => (status === "All" ? true : p.status === status))
        .filter((p) => {
          const q = search.trim().toLowerCase();
          if (!q) return true;
          return [p.name, p.sku, p.slug, p.category].some((v) => v.toLowerCase().includes(q));
        }),
    [products, search, category, status],
  );

  function doDelete(id: string) {
    setProducts(deleteManagedProduct(id));
    window.dispatchEvent(new Event("brandforge-products-changed"));
    setConfirmDelete(null);
    setNotice("Product deleted.");
  }

  function doDuplicate(id: string) {
    const copy = duplicateManagedProduct(id);
    if (copy) {
      setProducts(loadManagedProducts());
      window.dispatchEvent(new Event("brandforge-products-changed"));
      setNotice(`Duplicated as “${copy.name}” (Draft). Edit it to finish.`);
    }
  }

  function doReset() {
    setProducts(resetManagedProducts());
    window.dispatchEvent(new Event("brandforge-products-changed"));
    setConfirmReset(false);
    setNotice("Reset to the 8 default lanyards.");
  }

  return (
    <div>
      <AdminPageHeader
        title="Products"
        subtitle="Add, edit, duplicate or delete products — every field, including pricing tiers, specs and SEO. Products are saved in this browser — Medusa will move them to the server. The storefront reads this list, so changes show up on the site in the same browser. The lengths, widths, attachments and colours buyers pick are managed in Admin → Options."
        actions={<Link href="/admin/products/new" className="rounded-lg bg-navy px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800">+ Add New Product</Link>}
      />

      {notice && <p className="mt-4 rounded-lg bg-green-50 px-4 py-2 text-sm font-bold text-green-700">{notice}</p>}

      <div className="mt-6 flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, SKU or slug…"
          className="min-w-52 flex-1 rounded-lg border border-slate-300 px-3 py-2"
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2">
          <option value="All">All categories</option>
          {PRODUCT_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2">
          <option value="All">All statuses</option>
          <option value="Active">Active</option>
          <option value="Draft">Draft</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      <p className="mt-3 text-sm text-slate-500">
        {filtered.length} of {products.length} products
      </p>

      <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead>
            <tr className="bg-slate-50">
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Min</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id} className="border-t border-slate-200 align-top">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {p.imageDataUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.imageDataUrl} alt="" className="h-12 w-16 rounded border border-slate-200 object-cover" />
                    ) : (
                      <LanyardArt colour={p.colour} label={p.name} className="h-12 w-16 rounded border border-slate-200" />
                    )}
                    <div>
                      <p className="font-bold text-navy">
                        <Link href={productUrl(p)} className="hover:text-forge">{p.name}</Link>
                        {p.featured && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">Featured</span>}
                        {p.badge && <span className="ml-1 text-xs font-bold text-slate-500">· {p.badge}</span>}
                      </p>
                      <p className="text-xs text-slate-500">SKU {p.sku} · /{p.slug} · #{p.sortOrder}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">{p.category}</td>
                <td className="px-4 py-3 font-bold">{money(p.fromPrice)}</td>
                <td className="px-4 py-3">{p.minQty}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-1 text-xs font-bold ${p.status === "Active" ? "bg-green-100 text-green-700" : p.status === "Draft" ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-700"}`}>
                    {p.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/admin/products/${p.id}`} className="font-bold text-forge underline">Edit</Link>
                    <button type="button" onClick={() => doDuplicate(p.id)} className="font-bold text-navy underline">Duplicate</button>
                    <button type="button" onClick={() => setConfirmDelete(p.id)} className="font-bold text-red-600 underline">Delete</button>
                  </div>
                  {confirmDelete === p.id && (
                    <div className="mt-2 rounded-lg bg-red-50 p-2 text-xs">
                      Delete “{p.name}” for good?
                      <div className="mt-1 flex gap-2">
                        <button type="button" onClick={() => doDelete(p.id)} className="rounded bg-red-600 px-2 py-1 font-bold text-white">Yes, delete</button>
                        <button type="button" onClick={() => setConfirmDelete(null)} className="rounded border border-slate-300 px-2 py-1 font-bold">Cancel</button>
                      </div>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No products match — try a different search or filter, or add a new product.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-6">
        {confirmReset ? (
          <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm">
            <p className="font-bold text-red-700">Reset to the 8 default lanyards? This deletes every product you added or edited in this browser.</p>
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={doReset} className="rounded-lg bg-red-600 px-4 py-2 font-bold text-white">Yes, reset</button>
              <button type="button" onClick={() => setConfirmReset(false)} className="rounded-lg border border-slate-300 px-4 py-2 font-bold">Cancel</button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmReset(true)} className="rounded-lg border border-slate-300 px-5 py-2.5 font-bold text-navy">
            Reset to default products
          </button>
        )}
      </div>
    </div>
  );
}
