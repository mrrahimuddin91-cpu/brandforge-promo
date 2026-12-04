"use client";

// Shared create / edit order form (v7.4) — Admin → Orders.
// Create: /admin/orders/new. Edit: /admin/orders/[ref]/edit (same form,
// pre-filled). Pricing reuses the storefront's own logic exactly:
// tier price for the qty (unitPriceForManaged) + width/attachment
// add-ons from the live configurator options, shipping via shippingFor()
// (free over $99, else $9.99 flat), delivery extra once per order.
// Orders are saved to the same localStorage store as checkout orders,
// so they appear in the Orders list, Dashboard KPIs and invoice /
// quotation downloads as real orders — never as samples.

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ORDER_STATUSES,
  generateOrderRef,
  loadManagedProducts,
  unitPriceForManaged,
  type ManagedProduct,
  type Order,
  type OrderItem,
  type OrderStatus,
} from "@/lib/admin";
import { addOrderEverywhere, updateOrderEverywhere } from "@/lib/storeApi";
import { formatShortDate, money, shippingFor } from "@/lib/data";
import {
  activeDeliveryOptions,
  defaultDeliveryOption,
  deliveryDateFor,
  loadDeliveryOptions,
  type DeliveryOption,
} from "@/lib/delivery";
import { activeOptionsForGroup, loadConfigOptions, type ConfigOption } from "@/lib/options";
import { useConfigOptions } from "@/lib/useOptions";
import { useToday } from "@/lib/useToday";
import { AdminCard, AdminCardHeader, AdminPageHeader } from "@/components/admin/AdminUI";

const PRINT_LOCATIONS = ["Front & back", "Front only", "Back only"];

export type OrderFormItemDraft = {
  key: string;
  productSlug: string;
  qty: number;
  length: string;
  width: string;
  attachment: string;
  bandColour: string;
  imprintColour: string;
  printLocation: string;
  text: string;
  /** "" = use the computed tier price; otherwise an explicit override. */
  priceOverride: string;
  /** True when the product is no longer in the catalogue (edit only). */
  productMissing?: boolean;
  /** The stored line, so a missing product's summary/price survive an edit. */
  original?: OrderItem;
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function keyOf(): string {
  return `line-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6)}`;
}

/** The configurator choices a product offers, mirroring Configurator.tsx. */
function availableOptions(product: ManagedProduct, all: ConfigOption[]) {
  const lengths = activeOptionsForGroup(all, "lengths").map((o) => o.label);
  const widths = activeOptionsForGroup(all, "widths");
  const attachments = activeOptionsForGroup(all, "attachments");
  const colours = activeOptionsForGroup(all, "bandColours");
  const imprints = activeOptionsForGroup(all, "imprintColours").map((o) => o.label);
  const pick = (allLabels: string[], wanted: string[] | undefined, fallback: string[]) => {
    const list = wanted?.length ? allLabels.filter((l) => wanted.includes(l)) : allLabels;
    return list.length ? list : fallback;
  };
  return {
    lengths: pick(lengths, product.lengths, lengths),
    widths: pick(widths.map((w) => w.label), product.widths, widths.map((w) => w.label)),
    attachments: pick(attachments.map((a) => a.label), product.attachments, attachments.map((a) => a.label)),
    bandColours: pick(colours.map((c) => c.label), product.colours, colours.map((c) => c.label)),
    imprintColours: imprints.length ? imprints : ["White"],
    widthOptions: widths,
    attachmentOptions: attachments,
  };
}

function blankDraft(product: ManagedProduct, all: ConfigOption[]): OrderFormItemDraft {
  const avail = availableOptions(product, all);
  return {
    key: keyOf(),
    productSlug: product.slug,
    qty: product.minQty,
    length: avail.lengths.includes("36 in") ? "36 in" : (avail.lengths[0] ?? ""),
    width: avail.widths[1] ?? avail.widths[0] ?? "",
    attachment: avail.attachments[0] ?? "",
    bandColour: avail.bandColours[0] ?? "",
    imprintColour: avail.imprintColours.includes("White") ? "White" : (avail.imprintColours[0] ?? ""),
    printLocation: "Front & back",
    text: "",
    priceOverride: "",
  };
}

/** Best-effort parse of a stored configSummary back into the form fields. */
function draftFromItem(item: OrderItem, products: ManagedProduct[], all: ConfigOption[]): OrderFormItemDraft {
  const product = products.find((p) => p.slug === item.productSlug);
  if (!product) {
    return {
      key: keyOf(),
      productSlug: item.productSlug,
      qty: item.qty,
      length: "",
      width: "",
      attachment: "",
      bandColour: "",
      imprintColour: "",
      printLocation: "Front & back",
      text: "",
      priceOverride: String(item.unitPrice),
      productMissing: true,
      original: item,
    };
  }
  const parts = item.configSummary.split(" · ").map((s) => s.trim());
  const band = parts.find((p) => p.startsWith("Band: "))?.slice("Band: ".length) ?? "";
  const imprint = parts.find((p) => p.startsWith("Imprint: "))?.slice("Imprint: ".length) ?? "";
  const textMatch = item.configSummary.match(/Text: "([^"]*)"/);
  const printLocation = PRINT_LOCATIONS.find((loc) => parts.includes(loc)) ?? "Front & back";
  const avail = availableOptions(product, all);
  const first = (list: string[], value: string) => (value && list.includes(value) ? value : (list[0] ?? ""));
  return {
    key: keyOf(),
    productSlug: product.slug,
    qty: item.qty,
    length: first(avail.lengths, parts[0] ?? ""),
    width: first(avail.widths, parts[1] ?? ""),
    attachment: first(avail.attachments, parts[2] ?? ""),
    bandColour: first(avail.bandColours, band),
    imprintColour: first(avail.imprintColours, imprint),
    printLocation,
    text: textMatch?.[1] ?? "",
    priceOverride: "",
    original: item,
  };
}

/** Computed (tier + add-ons) unit price for a draft line. */
function computedUnit(
  product: ManagedProduct | undefined,
  draft: OrderFormItemDraft,
  all: ConfigOption[],
): number {
  if (!product) return 0;
  const base = unitPriceForManaged(product, draft.qty);
  const widthAdd = activeOptionsForGroup(all, "widths").find((o) => o.label === draft.width)?.add ?? 0;
  const attachmentAdd =
    activeOptionsForGroup(all, "attachments").find((o) => o.label === draft.attachment)?.add ?? 0;
  return round2(base + widthAdd + attachmentAdd);
}

function effectiveUnit(
  product: ManagedProduct | undefined,
  draft: OrderFormItemDraft,
  all: ConfigOption[],
): number {
  if (draft.productMissing && draft.original) {
    const override = parseFloat(draft.priceOverride);
    return Number.isFinite(override) && override > 0 ? round2(override) : draft.original.unitPrice;
  }
  const override = draft.priceOverride.trim() === "" ? NaN : parseFloat(draft.priceOverride);
  if (Number.isFinite(override) && override > 0) return round2(override);
  return computedUnit(product, draft, all);
}

function draftToOrderItem(
  draft: OrderFormItemDraft,
  products: ManagedProduct[],
  all: ConfigOption[],
  delivery: DeliveryOption,
): OrderItem | null {
  const product = products.find((p) => p.slug === draft.productSlug);
  if (!product) return null;
  const unitPrice = effectiveUnit(product, draft, all);
  if (draft.productMissing && draft.original) {
    return { ...draft.original, qty: draft.qty, unitPrice };
  }
  const isLanyard = product.category === "Lanyards";
  const configSummary = isLanyard
    ? `${draft.length} · ${draft.width} · ${draft.attachment} · Band: ${draft.bandColour} · Imprint: ${draft.imprintColour} · ${draft.printLocation}` +
      (draft.text ? ` · Text: "${draft.text}"` : "")
    : `Qty ${draft.qty} · ${product.category}`;
  return {
    productSlug: product.slug,
    productName: product.name,
    sku: product.sku,
    configSummary,
    unitPrice,
    qty: draft.qty,
    logoName: draft.original?.logoName,
    deliveryOptionId: delivery.id,
    deliveryLabel: delivery.label,
    deliveryDays: delivery.days,
    deliveryExtra: delivery.extraCharge,
  };
}

const inputCls =
  "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/20";
const labelCls = "text-sm font-semibold text-slate-700";

export default function OrderForm({
  mode,
  initial,
}: {
  mode: "create" | "edit";
  initial?: Order;
}) {
  const router = useRouter();
  const today = useToday();
  const [products] = useState<ManagedProduct[]>(() => loadManagedProducts());
  const [deliveryOptions] = useState<DeliveryOption[]>(() => loadDeliveryOptions());
  const allOptions = useConfigOptions();

  const [name, setName] = useState(initial?.name ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [company, setCompany] = useState(initial?.company ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [items, setItems] = useState<OrderFormItemDraft[]>(() =>
    initial
      ? initial.items.map((i) => draftFromItem(i, loadManagedProducts(), loadConfigOptions()))
      : [],
  );
  const [deliveryOptionId, setDeliveryOptionId] = useState(
    initial?.deliveryOptionId ?? defaultDeliveryOption(loadDeliveryOptions()).id,
  );
  const [eventDate, setEventDate] = useState(initial?.deliveryDate ?? "");
  const [poRequested, setPoRequested] = useState(initial?.poRequested ?? false);
  // "pending" (Stripe awaiting payment) is shown as unpaid in the form.
  const [paymentStatus, setPaymentStatus] = useState<"unpaid" | "paid">(
    initial?.paymentStatus === "paid" ? "paid" : "unpaid",
  );
  const [status, setStatus] = useState<OrderStatus>(initial?.status ?? "New");
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  // Plain values (not useMemo): the React Compiler rejects some derived
  // values as memo deps, and these are cheap to rebuild each render.
  const activeDelivery = activeDeliveryOptions(deliveryOptions);
  const delivery =
    activeDelivery.find((o) => o.id === deliveryOptionId) ??
    defaultDeliveryOption(deliveryOptions);
  const orderDate = initial ? new Date(initial.date) : today;
  const deliveryArrives = orderDate ? deliveryDateFor(delivery, orderDate) : null;
  const lineTotals = items.map((d) => {
    const product = products.find((p) => p.slug === d.productSlug);
    return round2(effectiveUnit(product, d, allOptions) * d.qty);
  });
  const subtotal = round2(lineTotals.reduce((s, t) => s + t, 0));
  const shipping = shippingFor(subtotal);
  const total = round2(subtotal + shipping + delivery.extraCharge);

  function updateDraft(key: string, patch: Partial<OrderFormItemDraft>) {
    setItems((prev) => prev.map((d) => (d.key === key ? { ...d, ...patch } : d)));
  }

  function changeProduct(key: string, slug: string) {
    const product = products.find((p) => p.slug === slug);
    if (!product) return;
    setItems((prev) =>
      prev.map((d) => (d.key === key ? { ...blankDraft(product, allOptions), key: d.key } : d)),
    );
  }

  function addItem() {
    const first = products.find((p) => p.status === "Active") ?? products[0];
    if (!first) return;
    setItems((prev) => [...prev, blankDraft(first, allOptions)]);
  }

  function validate(): string[] {
    const errs: string[] = [];
    if (!name.trim()) errs.push("Customer name is required.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      errs.push("A valid customer email is required.");
    if (items.length === 0) errs.push("Add at least one item to the order.");
    for (const d of items) {
      const product = products.find((p) => p.slug === d.productSlug);
      if (!product) {
        errs.push(`Item "${d.original?.productName ?? d.productSlug}" is no longer in the catalogue — remove it or pick a current product.`);
        continue;
      }
      if (!Number.isInteger(d.qty) || d.qty < product.minQty)
        errs.push(`"${product.name}": quantity must be at least ${product.minQty} (its minimum).`);
      if (d.priceOverride.trim() !== "") {
        const v = parseFloat(d.priceOverride);
        if (!Number.isFinite(v) || v <= 0)
          errs.push(`"${product.name}": the price override must be more than $0, or left blank for the computed price.`);
      }
      if (product.category === "Lanyards") {
        if (!d.length || !d.width || !d.attachment || !d.bandColour || !d.imprintColour)
          errs.push(`"${product.name}": pick a length, width, attachment, band colour and imprint colour.`);
      }
    }
    if (!activeDelivery.some((o) => o.id === delivery.id))
      errs.push("Pick an active delivery option.");
    return errs;
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    const errs = validate();
    setErrors(errs);
    if (errs.length > 0) return;
    const orderItems: OrderItem[] = [];
    for (const d of items) {
      const item = draftToOrderItem(d, products, allOptions, delivery);
      if (!item) continue;
      orderItems.push(item);
    }
    if (orderItems.length === 0) {
      setErrors(["Add at least one item to the order."]);
      return;
    }
    setSaving(true);
    const arrives = deliveryDateFor(delivery, initial ? new Date(initial.date) : new Date());
    if (mode === "create") {
      const ref = generateOrderRef();
      const order: Order = {
        ref,
        date: new Date().toISOString(),
        name: name.trim(),
        email: email.trim(),
        company: company.trim(),
        phone: phone.trim() || undefined,
        items: orderItems,
        subtotal,
        shipping,
        total,
        status: "New",
        revisionsUsed: 0,
        deliveryDate: eventDate || undefined,
        poRequested: poRequested || undefined,
        deliveryOptionId: delivery.id,
        deliveryLabel: delivery.label,
        deliveryDays: delivery.days,
        deliveryExtra: delivery.extraCharge,
        deliveryArrives: arrives.toISOString(),
        paymentMethod: "pay-later",
        paymentStatus,
        source: "admin",
        notes: notes.trim() || undefined,
      };
      addOrderEverywhere(order);
      router.push(`/admin/orders/${ref}`);
      return;
    }
    if (!initial) return;
    // Edit: ref and original order date never change. If a paid order's
    // total changed, record it plainly instead of silently rewriting it.
    const totalChangedNote =
      initial.paymentStatus === "paid" && round2(total) !== round2(initial.total)
        ? `Total changed from ${money(initial.total)} to ${money(total)} after payment.`
        : initial.totalChangedNote;
    updateOrderEverywhere(initial.ref, {
      name: name.trim(),
      email: email.trim(),
      company: company.trim(),
      phone: phone.trim() || undefined,
      items: orderItems,
      subtotal,
      shipping,
      total,
      status,
      deliveryDate: eventDate || undefined,
      poRequested: poRequested || undefined,
      deliveryOptionId: delivery.id,
      deliveryLabel: delivery.label,
      deliveryDays: delivery.days,
      deliveryExtra: delivery.extraCharge,
      deliveryArrives: arrives.toISOString(),
      paymentStatus,
      paymentMethod: initial.paymentMethod ?? "pay-later",
      notes: notes.trim() || undefined,
      totalChangedNote,
    });
    router.push(`/admin/orders/${initial.ref}`);
  }

  const sellable = products.filter((p) => p.status !== "Inactive");

  return (
    <div>
      <AdminPageHeader
        title={mode === "create" ? "Create order" : `Edit order ${initial?.ref ?? ""}`}
        subtitle={
          mode === "create"
            ? "For phone, email and WhatsApp orders — the same pricing, delivery and proof flow as checkout, created by hand. The order appears in Orders and on the Dashboard as a real order."
            : "Change the customer, items, delivery or payment. The order reference and original order date never change."
        }
      />

      <form onSubmit={save} className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Customer */}
          <AdminCard>
            <AdminCardHeader title="Customer" subtitle="Who is this order for?" />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <div>
                <label htmlFor="of-name" className={labelCls}>Full name *</label>
                <input id="of-name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="Customer name" />
              </div>
              <div>
                <label htmlFor="of-email" className={labelCls}>Email *</label>
                <input id="of-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="you@company.com" />
              </div>
              <div>
                <label htmlFor="of-company" className={labelCls}>Company / organisation</label>
                <input id="of-company" value={company} onChange={(e) => setCompany(e.target.value)} className={inputCls} placeholder="Optional" />
              </div>
              <div>
                <label htmlFor="of-phone" className={labelCls}>Phone</label>
                <input id="of-phone" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} placeholder="Optional" />
              </div>
            </div>
          </AdminCard>

          {/* Items */}
          <AdminCard>
            <AdminCardHeader
              title="Items"
              subtitle="Pick a product, quantity and configurator choices. The unit price is computed from that product's tier pricing for the quantity, plus width / attachment add-ons."
              action={
                <button
                  type="button"
                  onClick={addItem}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-navy px-3.5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  + Add item
                </button>
              }
            />
            <div className="space-y-4 p-5">
              {items.length === 0 && (
                <p className="rounded-lg bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
                  No items yet — click “Add item” to add the first one.
                </p>
              )}
              {items.map((d, idx) => {
                const product = products.find((p) => p.slug === d.productSlug);
                const avail = product ? availableOptions(product, allOptions) : null;
                const computed = product ? computedUnit(product, d, allOptions) : 0;
                const unit = product ? effectiveUnit(product, d, allOptions) : 0;
                const isLanyard = product?.category === "Lanyards";
                return (
                  <div key={d.key} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-bold text-slate-900">Item {idx + 1}</p>
                      <button
                        type="button"
                        onClick={() => setItems((prev) => prev.filter((x) => x.key !== d.key))}
                        className="text-sm font-semibold text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                    {d.productMissing && (
                      <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800">
                        “{d.original?.productName ?? d.productSlug}” is no longer in the product catalogue.
                        Its saved price and summary are kept — change the quantity or remove it, or pick a current product above.
                      </p>
                    )}
                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className={labelCls}>Product *</label>
                        <select
                          value={d.productSlug}
                          onChange={(e) => changeProduct(d.key, e.target.value)}
                          className={inputCls}
                        >
                          {d.productMissing && (
                            <option value={d.productSlug}>{d.original?.productName ?? d.productSlug} (no longer in catalogue)</option>
                          )}
                          {sellable.map((p) => (
                            <option key={p.id} value={p.slug}>
                              {p.name} ({p.sku}) — from {money(p.fromPrice)} · min {p.minQty}
                              {p.status === "Draft" ? " · Draft" : ""}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className={labelCls}>Quantity *</label>
                        <input
                          type="number"
                          min={product?.minQty ?? 1}
                          step={1}
                          value={d.qty}
                          onChange={(e) => updateDraft(d.key, { qty: Math.max(0, parseInt(e.target.value || "0", 10) || 0) })}
                          className={inputCls}
                        />
                        {product && (
                          <p className="mt-1 text-xs text-slate-400">
                            Minimum {product.minQty} for this product.
                            {d.qty < product.minQty ? " Quantity is below the minimum." : ""}
                          </p>
                        )}
                      </div>
                    </div>
                    {isLanyard && avail && (
                      <div className="mt-4 grid gap-4 sm:grid-cols-3">
                        <div>
                          <label className={labelCls}>Length</label>
                          <select value={d.length} onChange={(e) => updateDraft(d.key, { length: e.target.value })} className={inputCls}>
                            {avail.lengths.map((l) => <option key={l} value={l}>{l}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className={labelCls}>Width</label>
                          <select value={d.width} onChange={(e) => updateDraft(d.key, { width: e.target.value })} className={inputCls}>
                            {avail.widths.map((l) => {
                              const add = allOptions.find((o) => o.group === "widths" && o.label === l)?.add ?? 0;
                              return <option key={l} value={l}>{l}{add > 0 ? ` (+${money(add)})` : ""}</option>;
                            })}
                          </select>
                        </div>
                        <div>
                          <label className={labelCls}>Attachment</label>
                          <select value={d.attachment} onChange={(e) => updateDraft(d.key, { attachment: e.target.value })} className={inputCls}>
                            {avail.attachments.map((l) => {
                              const add = allOptions.find((o) => o.group === "attachments" && o.label === l)?.add ?? 0;
                              return <option key={l} value={l}>{l}{add > 0 ? ` (+${money(add)})` : ""}</option>;
                            })}
                          </select>
                        </div>
                        <div>
                          <label className={labelCls}>Band colour</label>
                          <select value={d.bandColour} onChange={(e) => updateDraft(d.key, { bandColour: e.target.value })} className={inputCls}>
                            {avail.bandColours.map((l) => <option key={l} value={l}>{l}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className={labelCls}>Imprint colour</label>
                          <select value={d.imprintColour} onChange={(e) => updateDraft(d.key, { imprintColour: e.target.value })} className={inputCls}>
                            {avail.imprintColours.map((l) => <option key={l} value={l}>{l}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className={labelCls}>Print location</label>
                          <select value={d.printLocation} onChange={(e) => updateDraft(d.key, { printLocation: e.target.value })} className={inputCls}>
                            {PRINT_LOCATIONS.map((l) => <option key={l} value={l}>{l}</option>)}
                          </select>
                        </div>
                        <div className="sm:col-span-3">
                          <label className={labelCls}>Imprint text (optional)</label>
                          <input value={d.text} onChange={(e) => updateDraft(d.key, { text: e.target.value })} className={inputCls} placeholder='e.g. ACME 2026' />
                        </div>
                      </div>
                    )}
                    <div className="mt-4 grid gap-4 sm:grid-cols-3">
                      <div>
                        <label className={labelCls}>Unit price (computed)</label>
                        <p className="mt-2 text-sm font-bold text-slate-900 tabular-nums">
                          {money(unit)} each
                          <span className="block text-xs font-normal text-slate-400">
                            Tier price {money(computed)} before any override
                          </span>
                        </p>
                      </div>
                      <div>
                        <label className={labelCls}>Price override $ (optional)</label>
                        <input
                          type="number"
                          min={0}
                          step={0.01}
                          value={d.priceOverride}
                          onChange={(e) => updateDraft(d.key, { priceOverride: e.target.value })}
                          placeholder="Leave blank for computed price"
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Line total</label>
                        <p className="mt-2 text-sm font-bold text-slate-900 tabular-nums">{money(lineTotals[idx] ?? 0)}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </AdminCard>

          {/* Delivery + payment */}
          <AdminCard>
            <AdminCardHeader title="Delivery & payment" subtitle="Same delivery options as checkout — the arrival date is counted from the order date." />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <div>
                <label htmlFor="of-delivery" className={labelCls}>Delivery option *</label>
                <select
                  id="of-delivery"
                  value={delivery.id}
                  onChange={(e) => setDeliveryOptionId(e.target.value)}
                  className={inputCls}
                >
                  {activeDelivery.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label} — {o.days} days {o.extraCharge === 0 ? "(free)" : `(+${money(o.extraCharge)})`}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-slate-400">
                  {deliveryArrives ? `Arrives ${formatShortDate(deliveryArrives)}` : "Arrival date shows after this page loads."}
                </p>
              </div>
              <div>
                <label htmlFor="of-event" className={labelCls}>Event / in-hands date (optional)</label>
                <input
                  id="of-event"
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Payment</label>
                <div className="mt-1 space-y-2">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                    <input type="radio" name="of-payment" checked={paymentStatus === "unpaid"} onChange={() => setPaymentStatus("unpaid")} />
                    Pay Later — unpaid (send the payment link after proof approval)
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                    <input type="radio" name="of-payment" checked={paymentStatus === "paid"} onChange={() => setPaymentStatus("paid")} />
                    Paid (already paid — e.g. by bank transfer or in person)
                  </label>
                </div>
              </div>
              {mode === "edit" && (
                <div>
                  <label htmlFor="of-status" className={labelCls}>Status</label>
                  <select id="of-status" value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)} className={inputCls}>
                    {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              )}
              <div className="sm:col-span-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                  <input type="checkbox" checked={poRequested} onChange={(e) => setPoRequested(e.target.checked)} />
                  Net 30 / pay by PO requested
                </label>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="of-notes" className={labelCls}>Internal note (optional — shown on the order detail, never to the buyer)</label>
                <textarea
                  id="of-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  className={inputCls}
                  placeholder="e.g. Taken by phone — customer will send the logo by WhatsApp."
                />
              </div>
            </div>
          </AdminCard>

          {errors.length > 0 && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="font-bold text-red-800">Please fix the following:</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-red-700">
                {errors.map((err) => <li key={err}>{err}</li>)}
              </ul>
            </div>
          )}
        </div>

        {/* Live summary */}
        <div>
          <AdminCard className="p-5 lg:sticky lg:top-24">
            <h2 className="font-bold text-slate-900">Order summary</h2>
            <div className="mt-3 space-y-3 text-sm">
              {items.map((d, i) => {
                const product = products.find((p) => p.slug === d.productSlug);
                return (
                  <div key={d.key} className="flex justify-between gap-3">
                    <span>
                      {d.qty} × {product?.name ?? d.original?.productName ?? d.productSlug}
                      <br /><span className="text-slate-500">{money(effectiveUnit(product, d, allOptions))} each</span>
                    </span>
                    <span className="font-bold tabular-nums">{money(lineTotals[i] ?? 0)}</span>
                  </div>
                );
              })}
              {items.length === 0 && <p className="text-slate-500">No items yet.</p>}
              <div className="flex justify-between border-t border-slate-200 pt-3"><span>Subtotal</span><span className="font-bold tabular-nums">{money(subtotal)}</span></div>
              <div className="flex justify-between">
                <span>Delivery — {delivery.label} ({delivery.days} days{deliveryArrives ? `, arrives ${formatShortDate(deliveryArrives)}` : ""})</span>
                <span className="font-bold tabular-nums">{delivery.extraCharge === 0 ? "Free" : money(delivery.extraCharge)}</span>
              </div>
              <div className="flex justify-between"><span>Shipping</span><span className="font-bold tabular-nums">{shipping === 0 ? "Free" : money(shipping)}</span></div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-bold text-slate-900">
                <span>Total</span><span className="tabular-nums">{money(total)}</span>
              </div>
              <p className="text-xs text-slate-500">
                {mode === "create"
                  ? "Saved as status New. If Pay Later, send the payment link from the order page after the proof is approved."
                  : "Saving updates this order in place — its reference and original order date never change."}
              </p>
              <button
                type="submit"
                disabled={saving}
                className="w-full cursor-pointer rounded-lg bg-forge px-4 py-3 font-bold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Saving…" : mode === "create" ? "Create order →" : "Save changes →"}
              </button>
              <Link
                href={mode === "create" ? "/admin/orders" : `/admin/orders/${initial?.ref ?? ""}`}
                className="block text-center text-sm font-semibold text-slate-600 hover:underline"
              >
                Cancel
              </Link>
            </div>
          </AdminCard>
        </div>
      </form>
    </div>
  );
}
