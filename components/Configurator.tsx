"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ATTACHMENTS,
  BAND_COLOURS,
  IMPRINT_COLOURS,
  LENGTHS,
  WIDTHS,
  money,
  unitPriceFor,
  type LanyardProduct,
} from "@/lib/data";
import { useCart } from "@/lib/cart";
import { loadProductOverrides, withOverride } from "@/lib/admin";
import LanyardArt from "./LanyardArt";

export default function Configurator({ product }: { product: LanyardProduct }) {
  const { addItem } = useCart();
  // Admin product overrides (this browser, v2) — price/min-qty edits in /admin/products.
  const [effective] = useState<LanyardProduct>(
    () => withOverride(product, loadProductOverrides()[product.slug]),
  );
  const [length, setLength] = useState("36 in");
  const [width, setWidth] = useState(WIDTHS[1]);
  const [attachment, setAttachment] = useState(ATTACHMENTS[0]);
  const [bandColour, setBandColour] = useState(BAND_COLOURS[0]);
  const [imprintColour, setImprintColour] = useState("White");
  const [qty, setQty] = useState(product.minQty);
  const [customText, setCustomText] = useState("");
  const [logoName, setLogoName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [added, setAdded] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const baseUnit = unitPriceFor(effective, Math.max(qty, effective.minQty));
  const unitPrice = baseUnit + width.add + attachment.add;
  const total = unitPrice * Math.max(qty, effective.minQty);
  const belowMin = qty < effective.minQty;

  const configSummary = useMemo(
    () =>
      `${length} · ${width.label} · ${attachment.label} · Band: ${bandColour.name} · Imprint: ${imprintColour}${customText ? ` · Text: "${customText}"` : ""}`,
    [length, width, attachment, bandColour, imprintColour, customText],
  );

  function onLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoName(`${file.name} (${Math.round(file.size / 1024)} KB)`);
    if (file.type.startsWith("image/")) {
      setLogoUrl(URL.createObjectURL(file));
    } else {
      setLogoUrl("");
    }
  }

  function addToCart() {
    if (belowMin) return;
    addItem({
      productSlug: product.slug,
      productName: product.name,
      sku: product.sku,
      colour: product.colour,
      configSummary,
      unitPrice,
      qty,
      logoName: logoName || undefined,
    });
    setAdded(true);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      {/* Preview */}
      <div>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <LanyardArt colour={bandColour.hex} label={`${product.name} preview`} className="h-72 w-full" />
          <div className="border-t border-slate-200 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Your design preview</p>
            <p className="mt-2 text-lg font-bold text-navy">
              {customText || "Your logo / text here"}
            </p>
            <p className="text-sm text-slate-600">
              Band: {bandColour.name} · Imprint: {imprintColour} · {length} · {width.label}
            </p>
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="Uploaded logo preview" className="mt-3 max-h-20 rounded border border-slate-200" />
            ) : logoName ? (
              <p className="mt-3 text-sm text-slate-600">Logo uploaded: {logoName} — preview shown after proof.</p>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                Upload a logo below, or type your text — the art team will place it on your free proof.
              </p>
            )}
          </div>
        </div>
        <div className="mt-4 rounded-xl bg-sky-50 p-4 text-sm text-sky-900">
          <strong>Free digital proof.</strong> Every order includes a proof before
          production. Choose “See Design, Pay Later” at checkout and you pay
          only after you approve it.
        </div>
      </div>

      {/* Options */}
      <div className="space-y-6">
        <div>
          <label className="font-bold text-navy">1. Length</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {LENGTHS.map((l) => (
              <button key={l} type="button" onClick={() => setLength(l)}
                className={`rounded-lg border px-3 py-2 text-sm font-semibold ${length === l ? "border-navy bg-navy text-white" : "border-slate-300 bg-white hover:border-navy"}`}>
                {l}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="font-bold text-navy">2. Width</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {WIDTHS.map((w) => (
              <button key={w.label} type="button" onClick={() => setWidth(w)}
                className={`rounded-lg border px-3 py-2 text-sm font-semibold ${width.label === w.label ? "border-navy bg-navy text-white" : "border-slate-300 bg-white hover:border-navy"}`}>
                {w.label}{w.add > 0 ? ` (+${money(w.add)})` : ""}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="font-bold text-navy">3. Attachment</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {ATTACHMENTS.map((a) => (
              <button key={a.label} type="button" onClick={() => setAttachment(a)}
                className={`rounded-lg border px-3 py-2 text-sm font-semibold ${attachment.label === a.label ? "border-navy bg-navy text-white" : "border-slate-300 bg-white hover:border-navy"}`}>
                {a.label}{a.add > 0 ? ` (+${money(a.add)})` : ""}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="font-bold text-navy">4. Band colour</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {BAND_COLOURS.map((c) => (
              <button key={c.name} type="button" onClick={() => setBandColour(c)} title={c.name}
                aria-label={`Band colour ${c.name}`}
                className={`h-9 w-9 rounded-full border-2 ${bandColour.name === c.name ? "border-navy ring-2 ring-forge" : "border-slate-300"}`}
                style={{ backgroundColor: c.hex }} />
            ))}
          </div>
          <p className="mt-1 text-sm text-slate-600">Selected: {bandColour.name}</p>
        </div>

        <div>
          <label className="font-bold text-navy">5. Imprint colour</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {IMPRINT_COLOURS.map((c) => (
              <button key={c} type="button" onClick={() => setImprintColour(c)}
                className={`rounded-lg border px-3 py-2 text-sm font-semibold ${imprintColour === c ? "border-navy bg-navy text-white" : "border-slate-300 bg-white hover:border-navy"}`}>
                {c}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="custom-text" className="font-bold text-navy">6. Your text (optional)</label>
          <input id="custom-text" value={customText} onChange={(e) => setCustomText(e.target.value)}
            placeholder="e.g. Riverside High School"
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2" maxLength={60} />
        </div>

        <div>
          <label className="font-bold text-navy">7. Upload your logo (optional)</label>
          <input ref={fileRef} type="file" accept="image/*,.pdf,.ai,.eps,.svg"
            onChange={onLogo} className="mt-2 block w-full text-sm" />
          <p className="mt-1 text-xs text-slate-500">
            Client-side preview only in this version — the file is not sent to a server yet.
            Vector files (AI, EPS, PDF) print sharpest; PNG/JPG at 300 DPI also work.
            {logoName && <span className="block font-semibold text-slate-700">Selected: {logoName}</span>}
          </p>
        </div>

        <div>
          <label htmlFor="qty" className="font-bold text-navy">
            8. Quantity <span className="font-normal text-slate-500">(minimum {effective.minQty})</span>
          </label>
          <div className="mt-2 flex items-center gap-2">
            <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="h-10 w-10 rounded-lg border border-slate-300 text-lg font-bold">−</button>
            <input id="qty" type="number" min={1} value={qty}
              onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
              className="h-10 w-24 rounded-lg border border-slate-300 px-3 text-center font-bold" />
            <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => q + 1)}
              className="h-10 w-10 rounded-lg border border-slate-300 text-lg font-bold">+</button>
            <span className="text-sm text-slate-600">× {money(unitPrice)} each</span>
          </div>
          {belowMin && (
            <p className="mt-2 text-sm font-semibold text-red-600">
              Minimum order for this style is {effective.minQty}. Increase the quantity to continue.
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {effective.tiers.map((t) => (
              <button key={t.qty} type="button" onClick={() => setQty(t.qty)}
                className={`rounded-full border px-3 py-1 text-xs font-bold ${qty === t.qty ? "border-navy bg-navy text-white" : "border-slate-300 hover:border-navy"}`}>
                {t.qty} · {money(t.price)}/ea
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-baseline justify-between">
            <span className="font-bold text-navy">Total</span>
            <span className="text-2xl font-black text-navy">{money(total)}</span>
          </div>
          <p className="text-sm text-slate-600">
            {Math.max(qty, effective.minQty)} × {money(unitPrice)} each · Free digital proof included · Free shipping over $99
          </p>
          <button type="button" onClick={addToCart} disabled={belowMin}
            className="mt-3 w-full rounded-lg bg-forge px-4 py-3 font-bold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50">
            Add to Cart
          </button>
          {added && (
            <p className="mt-3 text-center text-sm font-bold text-green-700">
              Added to cart. <Link href="/cart" className="underline">View cart →</Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
