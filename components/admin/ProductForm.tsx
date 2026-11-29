"use client";

import { useRef, useState } from "react";
import { money } from "@/lib/data";
import { activeOptionsForGroup, optionsForGroup } from "@/lib/options";
import { useConfigOptions } from "@/lib/useOptions";
import {
  PRODUCT_CATEGORIES,
  slugify,
  validateManagedProduct,
  type ManagedProduct,
} from "@/lib/admin";
import LanyardArt from "../LanyardArt";

const inputCls = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2";
const labelCls = "block text-sm font-bold text-navy";
const sectionCls = "rounded-xl border border-slate-200 bg-white p-5";

export type ToggleOptionItem = { label: string; add: number };

function ToggleList({
  label,
  options,
  selected,
  onChange,
  minOne,
}: {
  label: string;
  options: ToggleOptionItem[];
  selected: string[];
  onChange: (next: string[]) => void;
  /** When true, the last selected option cannot be removed. */
  minOne?: boolean;
}) {
  const allSelected = options.length > 0 && options.every((o) => selected.includes(o.label));
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <p className={labelCls}>{label}</p>
        {options.length > 0 && (
          <button
            type="button"
            onClick={() =>
              onChange(allSelected ? [] : options.map((o) => o.label))
            }
            className="text-xs font-bold text-forge underline"
          >
            {allSelected ? "Clear all" : "Select all"}
          </button>
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => {
          const on = selected.includes(o.label);
          const isLast = minOne && on && selected.length === 1;
          return (
            <button
              key={o.label}
              type="button"
              disabled={isLast}
              title={isLast ? "A product needs at least one option in this group" : undefined}
              onClick={() => onChange(on ? selected.filter((x) => x !== o.label) : [...selected, o.label])}
              className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${on ? "border-navy bg-navy text-white" : "border-slate-300 bg-white hover:border-navy"} ${isLast ? "cursor-not-allowed opacity-60" : ""}`}
            >
              {o.label}
              {o.add > 0 ? ` (+${money(o.add)})` : ""}
            </button>
          );
        })}
      </div>
      {options.length === 0 && (
        <p className="mt-1 text-sm text-amber-700">
          No options in this group yet — add some in{" "}
          <a href="/admin/options" className="font-bold underline">Admin → Options</a>.
        </p>
      )}
    </div>
  );
}

export default function ProductForm({
  initial,
  all,
  onSave,
  onCancel,
}: {
  initial: ManagedProduct;
  all: ManagedProduct[];
  onSave: (p: ManagedProduct) => void;
  onCancel: () => void;
}) {
  const [p, setP] = useState<ManagedProduct>(initial);
  const [errors, setErrors] = useState<string[]>([]);
  const [imageWarning, setImageWarning] = useState("");
  const [slugTouched, setSlugTouched] = useState(!!initial.slug);
  const fileRef = useRef<HTMLInputElement>(null);
  // v6: the option lists come from the admin options store, not hardcoded.
  // v6.1: useConfigOptions() re-reads the store live, so an option added
  // in Admin → Options appears here the moment this form opens — and
  // refreshes if the store changes while the form is open. New options
  // appear UNTICKED: tick them to offer them on this product.
  const allOptions = useConfigOptions();
  const optionItems = (group: "lengths" | "widths" | "attachments" | "bandColours"): ToggleOptionItem[] =>
    activeOptionsForGroup(allOptions, group).map((o) => ({ label: o.label, add: o.add }));

  // v6.1: if an option is renamed or deleted in Admin → Options while
  // this form is open, drop the stale label from this product's
  // selection (a renamed option is already renamed in the stored
  // product by the Options page; this covers the in-memory form state).
  // Never leave a group empty — fall back to all active options.
  // Done as a render-time adjustment (the React pattern for "adjusting
  // state when a prop changes") — this Next version forbids setState
  // inside an effect.
  const [prevAllOptions, setPrevAllOptions] = useState(allOptions);
  if (prevAllOptions !== allOptions) {
    setPrevAllOptions(allOptions);
    setP((prev) => {
      const prune = (
        selected: string[],
        group: "lengths" | "widths" | "attachments" | "bandColours",
      ) => {
        // Keep disabled options in the selection (re-enabling restores
        // them); drop only labels that no longer exist in the store.
        const existing = optionsForGroup(allOptions, group).map((o) => o.label);
        const kept = selected.filter((s) => existing.includes(s));
        return kept.length > 0
          ? kept
          : activeOptionsForGroup(allOptions, group).map((o) => o.label);
      };
      const next: ManagedProduct = {
        ...prev,
        lengths: prune(prev.lengths, "lengths"),
        widths: prune(prev.widths, "widths"),
        attachments: prune(prev.attachments, "attachments"),
        colours: prune(prev.colours, "bandColours"),
      };
      return JSON.stringify(next) === JSON.stringify(prev) ? prev : next;
    });
  }

  function set<K extends keyof ManagedProduct>(key: K, value: ManagedProduct[K]) {
    setP((prev) => ({ ...prev, [key]: value }));
  }

  function setName(name: string) {
    setP((prev) => ({
      ...prev,
      name,
      shortName: prev.shortName || name.replace(/ Lanyards?$/i, "").trim(),
      slug: slugTouched ? prev.slug : slugify(name),
      metaTitle: prev.metaTitle || `${name} — BrandForge Promo`,
    }));
  }

  function onImage(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result ?? "");
      setImageWarning(
        file.size > 500 * 1024
          ? `This image is ${Math.round(file.size / 1024)} KB — over the 500 KB guideline. It is stored in the browser, so very large images can slow the admin down. Use a smaller image if you can.`
          : "",
      );
      set("imageDataUrl", url);
    };
    reader.readAsDataURL(file);
  }

  function save() {
    const errs = validateManagedProduct(p, all);
    // v6: a lanyard needs at least one option in each configurator group.
    // v8: non-lanyard products use the generic buy box and carry no
    // lanyard options, so this check only applies to Lanyards.
    const optionErrs: string[] = [];
    if (p.category === "Lanyards") {
      if (p.lengths.length < 1) optionErrs.push("Pick at least one length for this product.");
      if (p.widths.length < 1) optionErrs.push("Pick at least one width for this product.");
      if (p.attachments.length < 1) optionErrs.push("Pick at least one attachment for this product.");
      if (p.colours.length < 1) optionErrs.push("Pick at least one band colour for this product.");
    }
    if (optionErrs.length) {
      setErrors([...errs, ...optionErrs]);
      return;
    }
    // Auto-fill SEO from name/description when left blank.
    const filled: ManagedProduct = {
      ...p,
      metaTitle: p.metaTitle.trim() || `${p.name} — BrandForge Promo`,
      metaDescription: p.metaDescription.trim() || p.description.slice(0, 155),
      ogTitle: p.ogTitle.trim() || p.metaTitle.trim() || `${p.name} — BrandForge Promo`,
      ogDescription: p.ogDescription.trim() || p.metaDescription.trim() || p.description.slice(0, 155),
      shortName: p.shortName.trim() || p.name,
      tiers: [...p.tiers].sort((a, b) => a.qty - b.qty),
    };
    const errs2 = validateManagedProduct(filled, all);
    if (errs2.length) {
      setErrors(errs2.length ? errs2 : errs);
      return;
    }
    onSave(filled);
  }

  const previewUrl =
    p.category === "Lanyards" ? `/lanyards/${p.slug || "your-slug"}` : `/products/${p.slug || "your-slug"}`;

  return (
    <div className="space-y-6">
      {errors.length > 0 && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-semibold text-red-700">
          {errors.map((e) => (
            <p key={e}>• {e}</p>
          ))}
        </div>
      )}

      {/* Basic */}
      <section className={sectionCls}>
        <h2 className="text-lg font-black text-navy">Basic info</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className={labelCls}>
            Product name *
            <input value={p.name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Silicone Wristbands" className={inputCls} />
          </label>
          <label className={labelCls}>
            Short name
            <input value={p.shortName} onChange={(e) => set("shortName", e.target.value)} placeholder="Shown in some lists" className={inputCls} />
          </label>
          <label className={labelCls}>
            Slug (URL) *
            <input
              value={p.slug}
              onChange={(e) => { setSlugTouched(true); set("slug", slugify(e.target.value)); }}
              placeholder="e.g. silicone-wristbands"
              className={inputCls}
            />
            <span className="text-xs font-normal text-slate-500">Live URL preview: {previewUrl}</span>
          </label>
          <label className={labelCls}>
            SKU *
            <input value={p.sku} onChange={(e) => set("sku", e.target.value)} placeholder="e.g. W01" className={inputCls} />
          </label>
          <label className={labelCls}>
            Category
            <select value={p.category} onChange={(e) => set("category", e.target.value as ManagedProduct["category"])} className={inputCls}>
              {PRODUCT_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            Status
            <select value={p.status} onChange={(e) => set("status", e.target.value as ManagedProduct["status"])} className={inputCls}>
              <option value="Active">Active — visible on storefront</option>
              <option value="Draft">Draft — hidden from storefront</option>
              <option value="Inactive">Inactive — hidden, shows as unavailable</option>
            </select>
          </label>
          <label className={labelCls}>
            Badge (optional)
            <input value={p.badge} onChange={(e) => set("badge", e.target.value)} placeholder="e.g. Bestseller, New, Sale" className={inputCls} />
          </label>
          <label className={labelCls}>
            Sort order
            <input type="number" value={p.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value) || 99)} className={inputCls} />
          </label>
          <label className="flex items-center gap-2 text-sm font-bold text-navy">
            <input type="checkbox" checked={p.featured} onChange={(e) => set("featured", e.target.checked)} className="h-5 w-5" />
            Featured — show in Bestselling lanyards on the homepage
          </label>
          <label className={labelCls}>
            Placeholder colour (used when no image is uploaded)
            <input type="color" value={p.colour} onChange={(e) => set("colour", e.target.value)} className="mt-1 block h-10 w-20 rounded border border-slate-300" />
          </label>
        </div>
        <label className={`${labelCls} mt-4`}>
          Short description
          <textarea value={p.shortDescription} onChange={(e) => set("shortDescription", e.target.value)} rows={2} className={inputCls} />
        </label>
        <label className={`${labelCls} mt-4`}>
          Full description
          <textarea value={p.description} onChange={(e) => set("description", e.target.value)} rows={4} className={inputCls} />
        </label>
        <label className={`${labelCls} mt-4`}>
          Best for (one per line)
          <textarea value={p.bestFor.join("\n")} onChange={(e) => set("bestFor", e.target.value.split("\n").map((x) => x.trim()).filter(Boolean))} rows={3} placeholder={"Conferences\nSchools\nTrade shows"} className={inputCls} />
        </label>
        <label className={`${labelCls} mt-4`}>
          Features (one per line)
          <textarea value={p.features.join("\n")} onChange={(e) => set("features", e.target.value.split("\n").map((x) => x.trim()).filter(Boolean))} rows={3} className={inputCls} />
        </label>
      </section>

      {/* Pricing */}
      <section className={sectionCls}>
        <h2 className="text-lg font-black text-navy">Pricing &amp; tiers</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className={labelCls}>
            From price ($ each) *
            <input type="number" step="0.01" min="0" value={p.fromPrice} onChange={(e) => set("fromPrice", Number(e.target.value) || 0)} className={inputCls} />
          </label>
          <label className={labelCls}>
            Compare-at price ($, optional)
            <input type="number" step="0.01" min="0" value={p.compareAtPrice ?? ""} onChange={(e) => set("compareAtPrice", e.target.value === "" ? null : Number(e.target.value) || 0)} className={inputCls} />
            <span className="text-xs font-normal text-slate-500">Shown crossed out when higher than the from price.</span>
          </label>
          <label className={labelCls}>
            Minimum quantity *
            <input type="number" min="1" value={p.minQty} onChange={(e) => set("minQty", Math.max(1, Number(e.target.value) || 1))} className={inputCls} />
          </label>
        </div>
        <p className={`${labelCls} mt-4`}>Tier pricing — price per unit falls as quantity rises</p>
        <div className="mt-2 space-y-2">
          {p.tiers.map((t, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <label className="text-sm">Qty
                <input type="number" min="1" value={t.qty} onChange={(e) => set("tiers", p.tiers.map((x, j) => (j === i ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) } : x)))} className="ml-1 w-24 rounded-lg border border-slate-300 px-2 py-1.5" />
              </label>
              <label className="text-sm">Price $
                <input type="number" step="0.01" min="0" value={t.price} onChange={(e) => set("tiers", p.tiers.map((x, j) => (j === i ? { ...x, price: Number(e.target.value) || 0 } : x)))} className="ml-1 w-24 rounded-lg border border-slate-300 px-2 py-1.5" />
              </label>
              <button type="button" onClick={() => set("tiers", p.tiers.filter((_, j) => j !== i))} className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-bold text-red-600">Remove</button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => set("tiers", [...p.tiers, { qty: (p.tiers[p.tiers.length - 1]?.qty ?? 1) * 2, price: p.fromPrice }])} className="mt-3 rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-navy">
          + Add tier
        </button>
        <p className="mt-2 text-xs text-slate-500">Tip: the from price should match the price of the largest tier.</p>
      </section>

      {/* Details */}
      <section className={sectionCls}>
        <h2 className="text-lg font-black text-navy">Details &amp; options</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className={labelCls}>
            Material
            <input value={p.material} onChange={(e) => set("material", e.target.value)} className={inputCls} />
          </label>
          <label className={labelCls}>
            Print method
            <input value={p.printMethod} onChange={(e) => set("printMethod", e.target.value)} placeholder="e.g. Screen printing" className={inputCls} />
          </label>
        </div>
        {p.category === "Lanyards" && (
          <>
            <p className="mt-1 text-sm text-slate-600">
              Configurator options for this product — tick the options this
              product offers (at least one in each group). <strong>New options
              you add in Admin → Options appear here, unticked — tick them to
              offer them on this product</strong>, then save the product. A
              product with no selection saved yet offers every active option.
              Manage the master lists (add / edit / delete, price add-ons) in{" "}
              <a href="/admin/options" className="font-bold text-forge underline">
                Admin → Options
              </a>
              .
            </p>
            <div className="mt-4 space-y-4">
              <ToggleList label="Lengths" options={optionItems("lengths")} selected={p.lengths} onChange={(v) => set("lengths", v)} minOne />
              <ToggleList label="Widths" options={optionItems("widths")} selected={p.widths} onChange={(v) => set("widths", v)} minOne />
              <ToggleList label="Attachments" options={optionItems("attachments")} selected={p.attachments} onChange={(v) => set("attachments", v)} minOne />
              <ToggleList label="Band colours" options={optionItems("bandColours")} selected={p.colours} onChange={(v) => set("colours", v)} minOne />
            </div>
          </>
        )}
        <p className={`${labelCls} mt-4`}>Specifications (key / value)</p>
        <div className="mt-2 space-y-2">
          {p.specifications.map((s, i) => (
            <div key={i} className="flex flex-wrap gap-2">
              <input value={s.key} placeholder="e.g. Material" onChange={(e) => set("specifications", p.specifications.map((x, j) => (j === i ? { ...x, key: e.target.value } : x)))} className="w-40 rounded-lg border border-slate-300 px-3 py-2" />
              <input value={s.value} placeholder="Value" onChange={(e) => set("specifications", p.specifications.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} className="flex-1 rounded-lg border border-slate-300 px-3 py-2" />
              <button type="button" onClick={() => set("specifications", p.specifications.filter((_, j) => j !== i))} className="rounded-lg border border-red-300 px-3 py-2 text-sm font-bold text-red-600">Remove</button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => set("specifications", [...p.specifications, { key: "", value: "" }])} className="mt-3 rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-navy">
          + Add specification
        </button>
      </section>

      {/* SEO */}
      <section className={sectionCls}>
        <h2 className="text-lg font-black text-navy">SEO &amp; meta</h2>
        <p className="mt-1 text-sm text-slate-600">Left blank, these are filled in automatically from the name and description when you save.</p>
        <div className="mt-4 space-y-4">
          <label className={labelCls}>
            Meta title
            <input value={p.metaTitle} onChange={(e) => set("metaTitle", e.target.value)} maxLength={70} placeholder="e.g. Custom Dye Sublimation Lanyards — BrandForge Promo" className={inputCls} />
            <span className="text-xs font-normal text-slate-500">{p.metaTitle.length}/70 characters</span>
          </label>
          <label className={labelCls}>
            Meta description
            <textarea value={p.metaDescription} onChange={(e) => set("metaDescription", e.target.value)} rows={3} maxLength={160} className={inputCls} />
            <span className="text-xs font-normal text-slate-500">{p.metaDescription.length}/160 characters</span>
          </label>
          <label className={labelCls}>
            Meta keywords (comma separated)
            <input value={p.metaKeywords} onChange={(e) => set("metaKeywords", e.target.value)} className={inputCls} />
          </label>
          <label className={labelCls}>
            OG title (social sharing, optional)
            <input value={p.ogTitle} onChange={(e) => set("ogTitle", e.target.value)} className={inputCls} />
          </label>
          <label className={labelCls}>
            OG description (optional)
            <textarea value={p.ogDescription} onChange={(e) => set("ogDescription", e.target.value)} rows={2} className={inputCls} />
          </label>
        </div>
      </section>

      {/* Media */}
      <section className={sectionCls}>
        <h2 className="text-lg font-black text-navy">Product image</h2>
        <p className="mt-1 text-sm text-slate-600">
          Client-side only in v3: the image is stored in this browser (as a data URL). Keep it under 500 KB. When no image is uploaded, the coloured initial-letter placeholder is shown instead.
        </p>
        <div className="mt-4 flex flex-wrap items-start gap-4">
          {p.imageDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.imageDataUrl} alt="Product preview" className="h-32 w-48 rounded-lg border border-slate-200 object-cover" />
          ) : (
            <LanyardArt colour={p.colour} label={p.name || "Product preview"} className="h-32 w-48 rounded-lg border border-slate-200" />
          )}
          <div>
            <input ref={fileRef} type="file" accept="image/*" onChange={(e) => onImage(e.target.files?.[0])} className="block text-sm" />
            {p.imageDataUrl && (
              <button type="button" onClick={() => { set("imageDataUrl", ""); setImageWarning(""); if (fileRef.current) fileRef.current.value = ""; }} className="mt-2 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-bold text-navy">
                Remove image — use placeholder
              </button>
            )}
            {imageWarning && <p className="mt-2 max-w-md text-sm font-semibold text-amber-700">{imageWarning}</p>}
          </div>
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={save} className="rounded-lg bg-forge px-6 py-3 font-bold text-white hover:bg-orange-600">
          Save product
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg border border-slate-300 px-6 py-3 font-bold text-navy">
          Cancel
        </button>
      </div>
    </div>
  );
}
