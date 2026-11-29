"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  FLAT_SHIPPING,
  FREE_SHIPPING_THRESHOLD,
  formatShortDate,
  money,
  orderByDate,
  toDateInputValue,
} from "@/lib/data";
import { activeOptionsForGroup } from "@/lib/options";
import { useConfigOptions } from "@/lib/useOptions";
import { useToday } from "@/lib/useToday";
import { useCart } from "@/lib/cart";
import { unitPriceForManaged, type ManagedProduct } from "@/lib/admin";
import { defaultDeliveryOption, deliveryDateFor, type DeliveryOption } from "@/lib/delivery";
import { DeliveryOptionPicker } from "./DeliveryOptions";
import LanyardArt from "./LanyardArt";

const STEPS = [
  "Colour & size",
  "Quantity",
  "Logo & text",
  "Decoration",
  "Preview & proof",
  "Delivery date",
  "All-in price",
];

const SAVED_DESIGNS_KEY = "brandforge_saved_designs";

/**
 * Configurator v4 (research §6, §8): 7 steps in order, price never hidden,
 * proof approval is a post-order gate (not a pre-cart blocker), delivery
 * date is an in-hands date, and the all-in total is visible before Add to Cart.
 */
export default function Configurator({ product }: { product: ManagedProduct }) {
  const { addItem } = useCart();
  const today = useToday();
  const effective = product;
  // v6: configurator options come from the admin store (lib/options.ts),
  // seeded from the launch values. Only Active options, in sort order,
  // and only the ones this product has selected (empty selection = all).
  const allOptions = useConfigOptions();
  const lengthsAll = activeOptionsForGroup(allOptions, "lengths").map((o) => o.label);
  const availableLengths = product.lengths?.length
    ? lengthsAll.filter((l) => product.lengths.includes(l))
    : lengthsAll;
  const lengthOptions = availableLengths.length ? availableLengths : lengthsAll;
  const widthsAll = activeOptionsForGroup(allOptions, "widths");
  const availableWidths = product.widths?.length
    ? widthsAll.filter((w) => product.widths.includes(w.label))
    : widthsAll;
  const widthOptions = availableWidths.length ? availableWidths : widthsAll;
  const attachmentsAll = activeOptionsForGroup(allOptions, "attachments");
  const availableAttachments = product.attachments?.length
    ? attachmentsAll.filter((a) => product.attachments.includes(a.label))
    : attachmentsAll;
  const attachmentOptions = availableAttachments.length ? availableAttachments : attachmentsAll;
  const coloursAll = activeOptionsForGroup(allOptions, "bandColours");
  const availableColours = product.colours?.length
    ? coloursAll.filter((c) => product.colours.includes(c.label))
    : coloursAll;
  const colourOptions = availableColours.length ? availableColours : coloursAll;
  const imprintOptions = activeOptionsForGroup(allOptions, "imprintColours").map((o) => o.label);
  const imprintColourOptions = imprintOptions.length ? imprintOptions : ["White"];

  const [length, setLength] = useState(lengthOptions.includes("36 in") ? "36 in" : lengthOptions[0]);
  const [width, setWidth] = useState(widthOptions[1] ?? widthOptions[0]);
  const [attachment, setAttachment] = useState(attachmentOptions[0]);
  const [bandColour, setBandColour] = useState(colourOptions[0]);
  const [imprintColour, setImprintColour] = useState("White");
  // If the admin deletes/disables the currently selected option, fall back
  // to the first available one instead of showing a stale choice.
  const safeLength = lengthOptions.includes(length) ? length : lengthOptions[0];
  const safeWidth = widthOptions.find((w) => w.label === width.label) ?? widthOptions[0];
  const safeAttachment = attachmentOptions.find((a) => a.label === attachment.label) ?? attachmentOptions[0];
  const safeBandColour = colourOptions.find((c) => c.label === bandColour.label) ?? colourOptions[0];
  const safeImprintColour = imprintColourOptions.includes(imprintColour) ? imprintColour : imprintColourOptions[0];
  const [printLocation, setPrintLocation] = useState("Front & back");
  const [qty, setQty] = useState(product.minQty);
  const [customText, setCustomText] = useState("");
  const [logoName, setLogoName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [logoWarning, setLogoWarning] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [deliveryOption, setDeliveryOption] = useState<DeliveryOption>(() => defaultDeliveryOption());
  const [added, setAdded] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const effectiveQty = Math.max(qty, effective.minQty);
  const baseUnit = unitPriceForManaged(effective, effectiveQty);
  const unitPrice = baseUnit + safeWidth.add + safeAttachment.add;
  const productsTotal = unitPrice * effectiveQty;
  const shipping = productsTotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING;
  // v5: the chosen delivery speed's extra charge (once per order at
  // checkout — the fastest line governs when several items differ).
  const deliveryExtra = deliveryOption.extraCharge;
  const deliveryArrives = today ? deliveryDateFor(deliveryOption, today) : null;
  const allInTotal = productsTotal + deliveryExtra + shipping;
  const belowMin = qty < effective.minQty;

  const tiers = [...effective.tiers].sort((a, b) => a.qty - b.qty);
  const nextTier = tiers.find((t) => t.qty > qty);
  const nextTierUnit = nextTier ? nextTier.price + safeWidth.add + safeAttachment.add : null;
  const nextTierTotal = nextTier && nextTierUnit !== null ? nextTierUnit * nextTier.qty : null;

  const event = useMemo(
    () => (eventDate ? new Date(`${eventDate}T12:00:00`) : null),
    [eventDate],
  );
  const orderBy = event ? orderByDate(event) : null;
  const eventTooSoon = orderBy && today ? orderBy < new Date(today.toDateString()) : false;

  // Plain values, not useMemo: the React Compiler rejects the derived
  // safe* option values as memo deps, and these strings are cheap to
  // rebuild each render (the compiler memoizes the component itself).
  const designSummary =
    `${product.name} (SKU ${product.sku}) — ${safeLength} · ${safeWidth.label} · ${safeAttachment.label} · ` +
    `Band: ${safeBandColour.label} · Imprint: ${safeImprintColour} · Print: ${printLocation}` +
    `${customText ? ` · Text: "${customText}"` : ""}` +
    `${logoName ? ` · Logo: ${logoName}` : " · Logo: to be uploaded"}` +
    ` · Qty ${effectiveQty} × ${money(unitPrice)} = ${money(productsTotal)}` +
    ` · Delivery: ${deliveryOption.label} (${deliveryOption.days} days${deliveryArrives ? `, arrives ${formatShortDate(deliveryArrives)}` : ""}${deliveryExtra > 0 ? `, +${money(deliveryExtra)}` : ", free"})` +
    ` · All-in total ${money(allInTotal)} (incl. delivery ${deliveryExtra === 0 ? "free" : money(deliveryExtra)} + shipping ${shipping === 0 ? "free" : money(shipping)})` +
    `${event ? ` · Need by ${formatShortDate(event)}` : ""}`;

  const configSummary =
    `${safeLength} · ${safeWidth.label} · ${safeAttachment.label} · Band: ${safeBandColour.label} · Imprint: ${safeImprintColour} · ${printLocation}` +
    `${customText ? ` · Text: "${customText}"` : ""}` +
    ` · Delivery: ${deliveryOption.label} (${deliveryOption.days} days${deliveryArrives ? `, arrives ${formatShortDate(deliveryArrives)}` : ""})` +
    `${event ? ` · Need by ${formatShortDate(event)}` : ""}`;

  const quoteHref = `/get-a-quote?product=${encodeURIComponent(product.name)}&qty=${effectiveQty}&eventDate=${eventDate}&details=${encodeURIComponent(designSummary)}`;
  const emailHref = `mailto:?subject=${encodeURIComponent(`My BrandForge design — ${product.name}`)}&body=${encodeURIComponent(
    `Here is the design I saved on BrandForge Promo:\n\n${designSummary}\n\nProduct page: ${typeof window !== "undefined" ? window.location.href : ""}\n\n(Design saved in this browser — emailing it to yourself lets you finish on another device. No account needed.)`,
  )}`;

  function onLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoName(`${file.name} (${Math.round(file.size / 1024)} KB)`);
    setLogoWarning("");
    if (file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      setLogoUrl(url);
      // Inline validation: warn on low-resolution raster artwork.
      const img = new Image();
      img.onload = () => {
        if (img.naturalWidth < 300) {
          setLogoWarning(
            `This image is only ${img.naturalWidth}px wide — it may print blurry at full size. ` +
              `Vector files (AI, EPS, PDF) or a 300 DPI PNG print sharpest. Our art team will check it free on your proof.`,
          );
        }
      };
      img.src = url;
    } else {
      setLogoUrl("");
    }
  }

  function saveDesign() {
    try {
      const raw = localStorage.getItem(SAVED_DESIGNS_KEY);
      const savedDesigns = raw ? JSON.parse(raw) : [];
      savedDesigns.push({ productSlug: product.slug, summary: designSummary, savedAt: new Date().toISOString() });
      localStorage.setItem(SAVED_DESIGNS_KEY, JSON.stringify(savedDesigns));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }

  async function copyDesignLink() {
    try {
      await navigator.clipboard.writeText(
        `${window.location.href}\n\n${designSummary}`,
      );
      setCopied(true);
    } catch {
      setCopied(false);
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
      qty: effectiveQty,
      logoName: logoName || undefined,
      deliveryOptionId: deliveryOption.id,
      deliveryLabel: deliveryOption.label,
      deliveryDays: deliveryOption.days,
      deliveryExtra: deliveryOption.extraCharge,
    });
    setAdded(true);
  }

  const totalBar = (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
        Step 7 — All-in total (before you add to cart)
      </p>
      <div className="mt-2 space-y-1 text-sm">
        <div className="flex justify-between">
          <span>{effectiveQty} × {money(unitPrice)} each</span>
          <span className="font-bold">{money(productsTotal)}</span>
        </div>
        <div className="flex justify-between">
          <span>Artwork &amp; setup</span>
          <span className="font-bold">$0.00 — included</span>
        </div>
        <div className="flex justify-between">
          <span>
            Delivery — {deliveryOption.label} ({deliveryOption.days} days
            {deliveryArrives ? `, arrives ${formatShortDate(deliveryArrives)}` : ""})
          </span>
          <span className="font-bold">{deliveryExtra === 0 ? "Free" : money(deliveryExtra)}</span>
        </div>
        <div className="flex justify-between">
          <span>Shipping {shipping === 0 ? "(free over $99)" : ""}</span>
          <span className="font-bold">{shipping === 0 ? "Free" : money(shipping)}</span>
        </div>
        <div className="flex justify-between border-t border-slate-200 pt-2 text-lg font-black text-navy">
          <span>All-in total</span>
          <span>{money(allInTotal)}</span>
        </div>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        Tax is calculated at checkout. No hidden fees — the delivery extra
        charge above is the only speed charge, and it is set by the store
        admin (see Step 6).
      </p>
      <button
        type="button"
        onClick={addToCart}
        disabled={belowMin}
        className="cursor-pointer mt-3 w-full rounded-lg bg-forge px-4 py-3 font-bold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Add to Cart — {money(allInTotal)}
      </button>
      <Link
        href={quoteHref}
        className="mt-2 block rounded-lg border border-navy px-4 py-3 text-center font-bold text-navy hover:bg-slate-100"
      >
        Request a Quote (pre-filled) →
      </Link>
      {added && (
        <p className="mt-3 text-center text-sm font-bold text-green-700">
          Added to cart. <Link href="/cart" className="underline">View cart →</Link>
        </p>
      )}
      <p className="mt-3 text-center text-xs text-slate-600">
        Free proof before production · Free artwork · Delivery guarantee ·
        Free samples on request
      </p>
    </div>
  );

  return (
    <div>
      {/* Step strip */}
      <ol className="mb-6 flex flex-wrap gap-2">
        {STEPS.map((s, i) => (
          <li
            key={s}
            className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-bold text-slate-700"
          >
            {i + 1}. {s}
          </li>
        ))}
      </ol>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Step 5 preview — sticky on desktop */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <LanyardArt colour={safeBandColour.hex} label={`${product.name} preview`} className="h-72 w-full" />
            <div className="border-t border-slate-200 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Step 5 — Your live preview
              </p>
              <p className="mt-2 text-lg font-bold text-navy">
                {customText || "Your logo / text here"}
              </p>
              <p className="text-sm text-slate-600">
                Band: {safeBandColour.label} · Imprint: {safeImprintColour} · {safeLength} · {safeWidth.label} · {printLocation}
              </p>
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt="Uploaded logo preview" className="mt-3 max-h-20 rounded border border-slate-200" />
              ) : logoName ? (
                <p className="mt-3 text-sm text-slate-600">Logo uploaded: {logoName} — placed on your free proof.</p>
              ) : (
                <p className="mt-3 text-sm text-slate-500">
                  Upload a logo below, or type your text — the art team will place it on your free proof.
                </p>
              )}
              <p className="mt-3 text-xs text-slate-500">
                Print area: {product.printMethod}. Full design shown on your
                free proof before anything prints — nothing goes into
                production until you approve it.
              </p>
            </div>
          </div>
          <div className="mt-4 rounded-xl bg-sky-50 p-4 text-sm text-sky-900">
            <strong>Free digital proof.</strong> Every order includes a proof
            before production, sent in 2–4 business hours. Choose “See Design,
            Pay Later” at checkout and you pay only after you approve it.
            Up to 5 revisions free.
          </div>
          {/* Save / share design — cross-device (research §3, §6). */}
          <div className="mt-4 rounded-xl border border-slate-200 p-4">
            <p className="font-bold text-navy">Save this design</p>
            <p className="mt-1 text-sm text-slate-600">
              Research on your phone, finish on your computer: save it here, or
              email yourself the summary.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={saveDesign}
                className="cursor-pointer rounded-lg border border-navy px-3 py-2 text-sm font-bold text-navy hover:bg-slate-50"
              >
                {saved ? "✓ Saved in this browser" : "Save design"}
              </button>
              <a
                href={emailHref}
                className="rounded-lg border border-navy px-3 py-2 text-sm font-bold text-navy hover:bg-slate-50"
              >
                Email me this design
              </a>
              <button
                type="button"
                onClick={copyDesignLink}
                className="cursor-pointer rounded-lg border border-navy px-3 py-2 text-sm font-bold text-navy hover:bg-slate-50"
              >
                {copied ? "✓ Link + summary copied" : "Copy design link"}
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Saved in this browser only — no account, no email backend yet.
              Emailing yourself the summary is the cross-device handoff.
            </p>
          </div>
        </div>

        {/* Options */}
        <div className="space-y-6">
          <div>
            <p className="font-bold text-navy">Step 1 — Colour &amp; size</p>
            <p className="mt-1 text-sm text-slate-600">Length</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {lengthOptions.map((l) => (
                <button key={l} type="button" onClick={() => setLength(l)}
                  className={`cursor-pointer rounded-lg border px-3 py-2 text-sm font-semibold ${safeLength === l ? "border-navy bg-navy text-white" : "border-slate-300 bg-white hover:border-navy"}`}>
                  {l}
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm text-slate-600">Width</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {widthOptions.map((w) => (
                <button key={w.label} type="button" onClick={() => setWidth(w)}
                  className={`cursor-pointer rounded-lg border px-3 py-2 text-sm font-semibold ${safeWidth.label === w.label ? "border-navy bg-navy text-white" : "border-slate-300 bg-white hover:border-navy"}`}>
                  {w.label}{w.add > 0 ? ` (+${money(w.add)})` : ""}
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm text-slate-600">Attachment</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {attachmentOptions.map((a) => (
                <button key={a.label} type="button" onClick={() => setAttachment(a)}
                  className={`cursor-pointer rounded-lg border px-3 py-2 text-sm font-semibold ${safeAttachment.label === a.label ? "border-navy bg-navy text-white" : "border-slate-300 bg-white hover:border-navy"}`}>
                  {a.label}{a.add > 0 ? ` (+${money(a.add)})` : ""}
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm text-slate-600">Band colour</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {colourOptions.map((c) => (
                <button key={c.label} type="button" onClick={() => setBandColour(c)} title={c.label}
                  aria-label={`Band colour ${c.label}`}
                  className={`cursor-pointer h-9 w-9 rounded-full border-2 ${safeBandColour.label === c.label ? "border-navy ring-2 ring-forge" : "border-slate-300"}`}
                  style={{ backgroundColor: c.hex }} />
              ))}
            </div>
            <p className="mt-1 text-sm text-slate-600">Selected: {safeBandColour.label}</p>
          </div>

          <div>
            <p className="font-bold text-navy">
              Step 2 — Quantity <span className="font-normal text-slate-500">(minimum {effective.minQty})</span>
            </p>
            <div className="mt-2 flex items-center gap-2">
              <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="cursor-pointer h-10 w-10 rounded-lg border border-slate-300 text-lg font-bold">−</button>
              <input id="qty" type="number" min={1} value={qty} inputMode="numeric"
                onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                className="h-10 w-24 rounded-lg border border-slate-300 px-3 text-center font-bold" />
              <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => q + 1)}
                className="cursor-pointer h-10 w-10 rounded-lg border border-slate-300 text-lg font-bold">+</button>
              <span className="text-sm text-slate-600">× {money(unitPrice)} each</span>
            </div>
            {belowMin && (
              <p className="mt-2 text-sm font-semibold text-red-600">
                Minimum order for this style is {effective.minQty}. Increase the quantity to continue.
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {tiers.map((t) => (
                <button key={t.qty} type="button" onClick={() => setQty(t.qty)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold ${qty === t.qty ? "border-navy bg-navy text-white" : "border-slate-300 hover:border-navy"}`}>
                  {t.qty} · {money(t.price)}/ea
                </button>
              ))}
            </div>
            {nextTier && nextTierUnit !== null && nextTierTotal !== null && (
              <p className="mt-2 rounded-lg bg-green-50 p-3 text-sm text-green-900">
                <strong>Next tier saves you money:</strong> order {nextTier.qty} at{" "}
                {money(nextTierUnit)}/ea — {money(unitPrice - nextTierUnit)} less per
                unit, {money(nextTierTotal)} total for {nextTier.qty} pieces.
              </p>
            )}
            <p className="mt-2 text-sm text-slate-600">
              At {effectiveQty}: <strong>{money(unitPrice)} each</strong> ·{" "}
              {money(productsTotal)} for the run. Tier prices are shown in full
              on this page — no hidden fees later.
            </p>
          </div>

          <div>
            <p className="font-bold text-navy">Step 3 — Logo &amp; text</p>
            <label htmlFor="custom-text" className="mt-2 block text-sm font-semibold text-slate-700">
              Your text (optional)
            </label>
            <input id="custom-text" value={customText} onChange={(e) => setCustomText(e.target.value)}
              placeholder="e.g. Riverside High School"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" maxLength={60} />
            <label className="mt-3 block text-sm font-semibold text-slate-700">
              Upload your logo (optional)
            </label>
            <input ref={fileRef} type="file" accept="image/*,.pdf,.ai,.eps,.svg"
              onChange={onLogo} className="mt-1 block w-full text-sm" />
            <p className="mt-1 text-xs text-slate-500">
              Accepted: AI, EPS, SVG, PDF, PNG, JPG. Vector files print
              sharpest; PNG/JPG at 300 DPI also work.{" "}
              <Link href="/contact" className="font-bold text-forge underline">
                Need artwork help? It&apos;s free.
              </Link>
              {logoName && <span className="block font-semibold text-slate-700">Selected: {logoName}</span>}
            </p>
            {logoWarning && (
              <p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                ⚠ {logoWarning}
              </p>
            )}
            <p className="mt-1 text-xs text-slate-500">
              Client-side preview only in this version — the file is not sent
              to a server yet; it travels with your order via the proof email.
            </p>
          </div>

          <div>
            <p className="font-bold text-navy">Step 4 — Decoration &amp; print location</p>
            <p className="mt-2 text-sm text-slate-600">Imprint colour</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {imprintColourOptions.map((c) => (
                <button key={c} type="button" onClick={() => setImprintColour(c)}
                  className={`cursor-pointer rounded-lg border px-3 py-2 text-sm font-semibold ${imprintColour === c ? "border-navy bg-navy text-white" : "border-slate-300 bg-white hover:border-navy"}`}>
                  {c}
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm text-slate-600">Print location</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {["Front & back", "Front only", "Back only"].map((loc) => (
                <button key={loc} type="button" onClick={() => setPrintLocation(loc)}
                  className={`cursor-pointer rounded-lg border px-3 py-2 text-sm font-semibold ${printLocation === loc ? "border-navy bg-navy text-white" : "border-slate-300 bg-white hover:border-navy"}`}>
                  {loc}
                </button>
              ))}
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Print method: {product.printMethod}. Material: {product.material}.
            </p>
          </div>

          <div>
            <p className="font-bold text-navy">Step 6 — Delivery speed</p>
            <p className="mt-1 text-sm text-slate-600">
              Pick how fast you need it. The delivery date is always counted
              from today — faster delivery costs extra, set by the store.
            </p>
            <div className="mt-3">
              <DeliveryOptionPicker
                value={deliveryOption}
                onChange={setDeliveryOption}
                today={today}
                eventDate={event}
              />
            </div>
            <label htmlFor="event-date" className="mt-4 block text-sm font-semibold text-slate-700">
              Need it for an event on…? (optional)
            </label>
            <input
              id="event-date"
              type="date"
              min={today ? toDateInputValue(today) : undefined}
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="mt-1 h-11 w-full rounded-lg border border-slate-300 px-3 font-semibold sm:w-64"
            />
            {event && orderBy && !eventTooSoon && (
              <p className="mt-2 rounded-lg bg-green-50 p-3 text-sm text-green-900">
                For delivery by <strong>{formatShortDate(event)}</strong>, order
                by <strong>{formatShortDate(orderBy)}</strong> on standard
                production (estimate). Production is 1–4 business days after
                you approve your proof, plus shipping.
              </p>
            )}
            {event && !eventTooSoon && deliveryArrives && deliveryArrives > new Date(event.toDateString()) && (
              <p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                <strong>{deliveryOption.label} delivery arrives {formatShortDate(deliveryArrives)}</strong>,
                after your event on {formatShortDate(event)} — pick a faster
                delivery option above.
              </p>
            )}
            {!event && (
              <p className="mt-2 text-sm text-slate-600">
                No date yet? Standard production is 1–4 business days after
                proof approval, plus shipping. You can also pick your date at
                checkout.
              </p>
            )}
          </div>

          {totalBar}
        </div>
      </div>

      {/* Sticky mobile bottom bar: live total + CTA, thumb-reachable. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <p className="text-xs text-slate-500">All-in total</p>
            <p className="text-lg font-black leading-tight text-navy">{money(allInTotal)}</p>
          </div>
          <button
            type="button"
            onClick={addToCart}
            disabled={belowMin}
            className="cursor-pointer rounded-lg bg-forge px-5 py-3 font-bold text-white hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Add to Cart
          </button>
          <Link href="/cart" className="rounded-lg border border-navy px-4 py-3 font-bold text-navy">
            Cart
          </Link>
        </div>
      </div>
      <div className="h-20 lg:hidden" aria-hidden="true" />
    </div>
  );
}
