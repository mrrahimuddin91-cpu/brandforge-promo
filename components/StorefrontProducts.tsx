"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  formatShortDate,
  money,
  orderByDate,
  SHOP_CATEGORIES,
  shippingFor,
  toDateInputValue,
  USE_CASES,
} from "@/lib/data";
import { useToday } from "@/lib/useToday";
import {
  categorySlug,
  loadManagedProducts,
  mergeMongoProducts,
  unitPriceForManaged,
  type ManagedProduct,
} from "@/lib/admin";
import { useCart } from "@/lib/cart";
import ProductCard from "./ProductCard";
import Configurator from "./Configurator";
import { DeliveryOptionPicker } from "./DeliveryOptions";
import { defaultDeliveryOption, deliveryDateFor, type DeliveryOption } from "@/lib/delivery";

/** Managed products from the admin store (this browser). Server render = seed.
 * v8.4: after mount, the client also fetches GET /api/products — which
 * is MongoDB-first on the server — and merges it in (mergeMongoProducts:
 * Mongo wins for unedited catalogue products, an admin edit made in
 * this browser wins for its slug, admin-added products are kept). If
 * MongoDB is unconfigured/empty/unreachable the API returns the seed
 * catalogue, so the merge is a no-op and the store works as before. */
export function useManagedProducts(): ManagedProduct[] {
  const [products, setProducts] = useState<ManagedProduct[]>(() => loadManagedProducts());
  const [, setTick] = useState(0);
  useEffect(() => {
    const refresh = () => setTick((t) => t + 1);
    window.addEventListener("storage", refresh);
    window.addEventListener("brandforge-products-changed", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("brandforge-products-changed", refresh);
    };
  }, []);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/products", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data || !Array.isArray(data.products) || data.products.length === 0) return;
        setProducts((current) => mergeMongoProducts(current, data.products as ManagedProduct[]));
      })
      .catch(() => {
        // MongoDB / API unavailable — the seed catalogue already shown
        // stays in place; the store works without it.
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return products;
}

export function activeProducts(products: ManagedProduct[], category?: string) {
  return products
    .filter((p) => p.status === "Active" && (!category || p.category === category))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

export function LanyardGrid() {
  const products = useManagedProducts();
  const list = activeProducts(products, "Lanyards");
  return (
    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {list.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
      {list.length === 0 && (
        <p className="text-slate-600">No lanyards are live right now.</p>
      )}
    </div>
  );
}

export function BestsellerGrid() {
  const products = useManagedProducts();
  const list = activeProducts(products, "Lanyards").filter((p) => p.featured);
  const show = list.length ? list : activeProducts(products, "Lanyards").slice(0, 8);
  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {show.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}

export function UseCaseGrid({ slug }: { slug: string }) {
  const products = useManagedProducts();
  const useCase = USE_CASES.find((u) => u.slug === slug);
  if (!useCase) return <p className="text-slate-600">Use-case not found.</p>;
  const matched = activeProducts(products).filter((p) =>
    p.bestFor.some((b) =>
      useCase.tags.some((t) => b.toLowerCase().includes(t.toLowerCase())),
    ),
  );
  const list = matched.length ? matched : activeProducts(products, "Lanyards");
  return (
    <div>
      <p className="mt-3 max-w-3xl text-lg text-slate-600">{useCase.note}</p>
      {matched.length === 0 && (
        <p className="mt-2 text-slate-600">
          No product is tagged for this use-case yet — here are our bestselling
          lanyards to start with, and a quote covers anything else.
        </p>
      )}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href={`/get-a-quote?use=${encodeURIComponent(useCase.name)}`}
          className="rounded-lg bg-forge px-6 py-3 font-bold text-white hover:bg-orange-600"
        >
          Get a quote for {useCase.name}
        </Link>
        <Link
          href="/lanyards"
          className="rounded-lg border border-navy px-6 py-3 font-bold text-navy hover:bg-slate-50"
        >
          Browse all lanyards →
        </Link>
      </div>
    </div>
  );
}

export function ShopCategoryGrid({ slug }: { slug: string }) {
  const products = useManagedProducts();
  const cat = SHOP_CATEGORIES.find((c) => c.slug === slug);
  if (!cat) return <p className="text-slate-600">Category not found.</p>;
  const list = activeProducts(products).filter(
    (p) => productCategorySlug(p) === slug,
  );
  if (list.length === 0) {
    return (
      <div>
        <p className="mt-3 text-lg text-slate-600">{cat.description}</p>
        <p className="mt-2 text-slate-600">
          Expected pricing: {cat.fromPrice} · {cat.minQty}. The full online
          configurator for {cat.name.toLowerCase()} is being built next, after lanyards.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/lanyards" className="rounded-lg bg-forge px-6 py-3 font-bold text-white hover:bg-orange-600">
            Shop Lanyards — live now →
          </Link>
          <Link href={`/get-a-quote?product=${encodeURIComponent(cat.name)}`} className="rounded-lg border border-navy px-6 py-3 font-bold text-navy hover:bg-slate-50">
            Get a quote for {cat.name}
          </Link>
        </div>
        <p className="mt-8 text-sm text-slate-500">
          In a hurry? Email{" "}
          <a className="font-bold text-forge underline" href="mailto:sales@brandforgepromo.com">
            sales@brandforgepromo.com
          </a>{" "}
          with your quantity and deadline and we will quote {cat.name.toLowerCase()} by email.
        </p>
      </div>
    );
  }
  return (
    <div>
      <p className="mt-3 max-w-3xl text-lg text-slate-600">{cat.description}</p>
      {/* v8: "Lanyard" in this category is the existing lanyard range — link
          to it instead of duplicating the 8 lanyard products here. */}
      {slug === "lanyard-card" && (
        <div className="mt-6">
          <Link href="/lanyards" className="block rounded-xl border border-slate-200 p-5 transition hover:border-forge hover:shadow-md">
            <h3 className="font-bold text-navy">Lanyards →</h3>
            <p className="mt-1 text-sm text-slate-600">
              Browse the 8 live lanyard styles — dye sublimation, polyester, nylon, woven and more, from $0.26 at 1,000+.
            </p>
          </Link>
        </div>
      )}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}

function productCategorySlug(p: ManagedProduct): string {
  return categorySlug(p.category);
}

function GenericBuyBox({ product }: { product: ManagedProduct }) {
  const { addItem } = useCart();
  const today = useToday();
  const [qty, setQty] = useState(product.minQty);
  const [eventDate, setEventDate] = useState("");
  const [deliveryOption, setDeliveryOption] = useState<DeliveryOption>(() => defaultDeliveryOption());
  const [added, setAdded] = useState(false);
  const effectiveQty = Math.max(qty, product.minQty);
  const unit = unitPriceForManaged(product, effectiveQty);
  const productsTotal = unit * effectiveQty;
  const shipping = shippingFor(productsTotal);
  const deliveryExtra = deliveryOption.extraCharge;
  const deliveryArrives = today ? deliveryDateFor(deliveryOption, today) : null;
  const allIn = productsTotal + deliveryExtra + shipping;
  const belowMin = qty < product.minQty;
  const event = eventDate ? new Date(`${eventDate}T12:00:00`) : null;
  const orderBy = event ? orderByDate(event) : null;
  const quoteHref = `/get-a-quote?product=${encodeURIComponent(product.name)}&qty=${effectiveQty}&eventDate=${eventDate}&details=${encodeURIComponent(
    `${product.name} (SKU ${product.sku}) · Qty ${effectiveQty} × ${money(unit)} = ${money(productsTotal)} · Delivery ${deliveryOption.label} (${deliveryOption.days} days${deliveryExtra > 0 ? `, +${money(deliveryExtra)}` : ""}) · All-in ${money(allIn)}${event ? ` · Need by ${formatShortDate(event)}` : ""}`,
  )}`;
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <label htmlFor="qty" className="font-bold text-navy">
          Quantity <span className="font-normal text-slate-500">(minimum {product.minQty})</span>
        </label>
        <div className="mt-2 flex items-center gap-2">
          <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))} className="cursor-pointer h-10 w-10 rounded-lg border border-slate-300 text-lg font-bold">−</button>
          <input id="qty" type="number" min={1} value={qty} inputMode="numeric" onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} className="h-10 w-24 rounded-lg border border-slate-300 px-3 text-center font-bold" />
          <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => q + 1)} className="cursor-pointer h-10 w-10 rounded-lg border border-slate-300 text-lg font-bold">+</button>
          <span className="text-sm text-slate-600">× {money(unit)} each</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {product.tiers.map((t) => (
            <button key={t.qty} type="button" onClick={() => setQty(t.qty)} className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold ${qty === t.qty ? "border-navy bg-navy text-white" : "border-slate-300 hover:border-navy"}`}>
              {t.qty} · {money(t.price)}/ea
            </button>
          ))}
        </div>
        {belowMin && <p className="mt-2 text-sm font-semibold text-red-600">Minimum order is {product.minQty}.</p>}
      </div>
      <div>
        <p className="font-bold text-navy">Delivery speed</p>
        <p className="mt-1 text-sm text-slate-600">
          Pick how fast you need it — the date is always counted from today.
        </p>
        <div className="mt-2">
          <DeliveryOptionPicker value={deliveryOption} onChange={setDeliveryOption} today={today} eventDate={event} />
        </div>
      </div>
      <div>
        <label htmlFor="gb-event-date" className="font-bold text-navy">Need it for an event on…? (optional)</label>
        <input
          id="gb-event-date"
          type="date"
          min={today ? toDateInputValue(today) : undefined}
          value={eventDate}
          onChange={(e) => setEventDate(e.target.value)}
          className="mt-2 block h-11 w-full rounded-lg border border-slate-300 px-3 font-semibold sm:w-64"
        />
        {event && orderBy && (
          <p className="mt-2 text-sm text-slate-600">
            For delivery by <strong>{formatShortDate(event)}</strong>, order by{" "}
            <strong>{formatShortDate(orderBy)}</strong> on standard production (estimate).
          </p>
        )}
        {!event && (
          <p className="mt-2 text-sm text-slate-600">
            Standard production is 1–4 business days after proof approval, plus shipping.
          </p>
        )}
      </div>
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">All-in total</p>
        <div className="mt-2 space-y-1 text-sm">
          <div className="flex justify-between"><span>{effectiveQty} × {money(unit)} each</span><span className="font-bold">{money(productsTotal)}</span></div>
          <div className="flex justify-between"><span>Artwork &amp; setup</span><span className="font-bold">$0.00 — included</span></div>
          <div className="flex justify-between">
            <span>Delivery — {deliveryOption.label} ({deliveryOption.days} days{deliveryArrives ? `, arrives ${formatShortDate(deliveryArrives)}` : ""})</span>
            <span className="font-bold">{deliveryExtra === 0 ? "Free" : money(deliveryExtra)}</span>
          </div>
          <div className="flex justify-between"><span>Shipping</span><span className="font-bold">{shipping === 0 ? "Free" : money(shipping)}</span></div>
          <div className="flex justify-between border-t border-slate-200 pt-2 text-lg font-black text-navy"><span>All-in total</span><span>{money(allIn)}</span></div>
        </div>
        <p className="mt-1 text-xs text-slate-500">Tax is calculated at checkout. Free digital proof included.</p>
        <button
          type="button"
          disabled={belowMin}
          onClick={() => {
            addItem({
              productSlug: product.slug,
              productName: product.name,
              sku: product.sku,
              colour: product.colour,
              configSummary: `Qty ${effectiveQty} · ${product.category} · Delivery: ${deliveryOption.label} (${deliveryOption.days} days${deliveryArrives ? `, arrives ${formatShortDate(deliveryArrives)}` : ""})${event ? ` · Need by ${formatShortDate(event)}` : ""}`,
              unitPrice: unit,
              qty: effectiveQty,
              deliveryOptionId: deliveryOption.id,
              deliveryLabel: deliveryOption.label,
              deliveryDays: deliveryOption.days,
              deliveryExtra: deliveryOption.extraCharge,
            });
            setAdded(true);
          }}
          className="mt-3 w-full cursor-pointer rounded-lg bg-forge px-4 py-3 font-bold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Add to Cart — {money(allIn)}
        </button>
        <Link href={quoteHref} className="mt-2 block rounded-lg border border-navy px-4 py-3 text-center font-bold text-navy hover:bg-slate-100">
          Request a Quote (pre-filled) →
        </Link>
        {added && (
          <p className="mt-3 text-center text-sm font-bold text-green-700">
            Added to cart. <Link href="/cart" className="underline">View cart →</Link>
          </p>
        )}
        <p className="mt-3 text-center text-xs text-slate-600">
          Free proof before production · Free artwork · Delivery guarantee
        </p>
      </div>
    </div>
  );
}

export function ProductDetail({ slug }: { slug: string }) {
  const products = useManagedProducts();
  const product = products.find((p) => p.slug === slug);
  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14">
        <h1 className="text-3xl font-black text-navy">Product not found</h1>
        <p className="mt-3 text-slate-600">
          This product may have been deleted or renamed in the admin. Check the
          live products on the category page.
        </p>
        <Link href="/lanyards" className="mt-6 inline-block rounded-lg bg-navy px-6 py-3 font-bold text-white">
          Browse lanyards →
        </Link>
      </div>
    );
  }
  const isLanyard = product.category === "Lanyards";
  const others = activeProducts(products, product.category)
    .filter((p) => p.slug !== product.slug)
    .slice(0, 4);
  const backHref = isLanyard ? "/lanyards" : `/shop/${productCategorySlug(product)}`;
  const backLabel = isLanyard ? "Lanyards" : product.category;
  const maxTierQty = Math.max(...product.tiers.map((t) => t.qty));
  // v6: availability lives here in Details & specs, not as a badge at
  // the top of the page (the top banner was removed — see below).
  const baseSpecs = product.specifications?.length
    ? product.specifications
    : [
        { key: "Material", value: product.material },
        { key: "Print method", value: product.printMethod },
        { key: "Minimum quantity", value: String(product.minQty) },
      ];
  const specs = baseSpecs.some((s) => s.key.toLowerCase() === "availability")
    ? baseSpecs
    : [
        ...baseSpecs,
        {
          key: "Availability",
          value: product.status === "Active" ? "In stock — made to order" : "Currently unavailable",
        },
      ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <p className="text-sm text-slate-500">
        <Link href="/" className="hover:text-forge">Home</Link> ·{" "}
        <Link href={backHref} className="hover:text-forge">{backLabel}</Link> · {product.name}
      </p>
      {/* v6/v6.2: the product page top starts clean — title, price, reviews.
          The green "Free proof before production · Delivery by your event
          date" banner, the "Delivery from …" line and the "In stock — made
          to order" badge that used to sit here were removed at the owner's
          request, and in v6.2 the product image + intro block (image,
          description, Best for, features, blue free-proof box) was removed
          from the top too. That information is not lost: the description,
          Best for and features live in "About this product" below the
          configurator, the free-proof promise is under the Add to Cart
          CTA, delivery speeds are picked in Configurator Step 6 and shown
          in cart/checkout, availability is a line in Details & specs, and
          the configurator's live preview is the product visual. */}
      <div className="mt-4">
        <div>
          <h1 className="text-3xl font-black text-navy sm:text-4xl">{product.name}</h1>
          <p className="mt-2 text-slate-600">
            SKU {product.sku} · Minimum {product.minQty} · From {money(product.fromPrice)} each at {maxTierQty.toLocaleString()}+
            {product.compareAtPrice && product.compareAtPrice > product.fromPrice && (
              <span className="ml-2 text-slate-400 line-through">{money(product.compareAtPrice)}</span>
            )}
          </p>
          {/* Honest review state (research §5): no invented reviews. */}
          <p className="mt-2 text-sm text-slate-600">
            <span aria-label="No reviews yet">☆☆☆☆☆</span>{" "}
            <span className="font-semibold text-navy">Be the first to review this product</span>
            {" — "}BrandForge Promo is a new store; reviews from our first orders will appear here.
          </p>
          {product.badge && (
            <p className="mt-2 inline-block rounded bg-amber-100 px-3 py-1 text-sm font-bold text-amber-800">{product.badge}</p>
          )}
        </div>
      </div>

      {/* v6.2: no image + intro block at the top — the page goes straight
          from title / price / reviews to the configurator. The
          description, Best for and features moved to "About this product"
          below the configurator; the configurator's live preview is the
          product visual. */}
      {/* Configurator / buy box (full width — it has its own sticky preview). */}
      <div className="mt-10">
        {product.status === "Active" ? (
          isLanyard ? <Configurator product={product} /> : <GenericBuyBox product={product} />
        ) : (
          <p className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-slate-600">
            This product is not available to order right now.
          </p>
        )}
      </div>

      {/* Tier pricing — server-rendered text so it is indexable (research §3). */}
      <div className="mt-12">
        <h2 className="text-xl font-black text-navy">Tier pricing (launch pricing)</h2>
        <p className="mt-1 text-sm text-slate-600">
          Per-unit price falls as quantity rises. The price at your quantity is
          shown live in the configurator above.
        </p>
        <table className="mt-4 w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 text-sm">
          <thead>
            <tr className="bg-slate-50 text-left">
              <th className="px-4 py-3">Quantity</th>
              <th className="px-4 py-3">Price each</th>
            </tr>
          </thead>
          <tbody>
            {[...product.tiers].sort((a, b) => a.qty - b.qty).map((t) => (
              <tr key={t.qty} className="border-t border-slate-200">
                <td className="px-4 py-2.5 font-semibold">{t.qty}+</td>
                <td className="px-4 py-2.5">{money(t.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* v6.2: About this product — the description, Best for and features
          that used to sit at the top of the page, moved below the
          configurator and tier pricing. No blue free-proof box here — the
          configurator already shows that promise under Add to Cart. */}
      <section className="mt-12">
        <h2 className="text-xl font-black text-navy">About this product</h2>
        {product.imageDataUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.imageDataUrl} alt={product.name} className="mt-4 max-w-md rounded-xl border border-slate-200 object-cover" />
        )}
        <p className="mt-3 max-w-3xl text-lg text-slate-700">{product.description}</p>
        {product.bestFor.length > 0 && (
          <p className="mt-2 text-sm text-slate-600">Best for: {product.bestFor.join(" · ")}</p>
        )}
        {product.features.length > 0 && (
          <ul className="mt-4 list-disc space-y-1 pl-5 text-slate-700">
            {product.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        )}
      </section>

      {/* Accordions: details, decoration, production, reviews, FAQs. */}
      <div className="mt-12 space-y-4">
        <details className="rounded-xl border border-slate-200 p-5" open>
          <summary className="cursor-pointer text-lg font-black text-navy">Details &amp; specs</summary>
          <dl className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200">
            {specs.map((s) => (
              <div key={s.key} className="flex justify-between gap-4 px-4 py-3">
                <dt className="font-semibold">{s.key}</dt>
                <dd className="text-right">{s.value}</dd>
              </div>
            ))}
          </dl>
        </details>
        <details className="rounded-xl border border-slate-200 p-5">
          <summary className="cursor-pointer text-lg font-black text-navy">Decoration &amp; print area</summary>
          <p className="mt-3 text-slate-700">
            Print method: {product.printMethod}. Material: {product.material}.
            Your artwork is placed in the print area shown in the live preview
            and confirmed on your free proof — the proof shows exactly what
            will print, including colours and placement.
          </p>
          <p className="mt-2 text-slate-700">
            Accepted artwork: AI, EPS, SVG, PDF, PNG, JPG. Vector files print
            sharpest; PNG/JPG at 300 DPI also work. No logo? Our art team
            helps free — just ask at checkout or on the quote form.
          </p>
        </details>
        <details className="rounded-xl border border-slate-200 p-5">
          <summary className="cursor-pointer text-lg font-black text-navy">Production &amp; shipping</summary>
          <p className="mt-3 text-slate-700">
            Production is 1–4 business days after you approve your free proof,
            plus shipping time. Shipping is free on orders over $99, otherwise
            $9.99 flat. Need it sooner? Rush production is available on most
            styles — request rush in a quote and we will confirm the date
            honestly before you commit.
          </p>
          <p className="mt-2 text-slate-700">
            Every order ships tracked to all 50 states. If it is our mistake,
            a defect or non-delivery, we remake or refund — report any problem
            within 30 days of delivery.
          </p>
        </details>
        <details className="rounded-xl border border-slate-200 p-5">
          <summary className="cursor-pointer text-lg font-black text-navy">Reviews</summary>
          <p className="mt-3 text-slate-700">
            No reviews yet for this product. BrandForge Promo is a new store —
            verified reviews from our first orders will appear here, and we
            will not invent them.
          </p>
        </details>
        <details className="rounded-xl border border-slate-200 p-5">
          <summary className="cursor-pointer text-lg font-black text-navy">Frequently asked questions</summary>
          <div className="mt-3 space-y-3 text-slate-700">
            <p><strong>What is the minimum order?</strong> {product.minQty} for this style. Each product page shows its minimum.</p>
            <p><strong>How does the free proof work?</strong> After you submit an order, we email a digital proof in 2–4 business hours. Up to 5 revisions are free, and nothing goes into production until you approve it.</p>
            <p><strong>When will my order arrive?</strong> Pick your in-hands date in the configurator — it shows the order-by date on standard production. Production is 1–4 business days after proof approval, plus shipping.</p>
            <p><strong>Can I pay by PO or Net 30?</strong> Yes, for approved business, school and government orders — tick “Net 30 / pay by PO” at checkout or on the quote form and we will invoice you.</p>
            <p><strong>Can I order a sample first?</strong> Yes — many styles start at just {product.minQty} piece{product.minQty > 1 ? "s" : ""}, so you can order a small run to check quality before a larger order.</p>
          </div>
        </details>
      </div>

      {others.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-black text-navy">You may also like</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {others.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
