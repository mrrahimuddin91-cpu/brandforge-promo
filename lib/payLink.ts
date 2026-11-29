// BrandForge Promo — pay-later payment links (v6.3).
// WHY the order is encoded in the link: orders live in localStorage in
// ONE browser only, so a plain `/pay/BF-835006` link opened on the
// customer's phone would find no order. Encoding the order summary in
// the link (`?o=…`) makes the link work on ANY device/browser. This is
// a workaround until Medusa gives us server-side orders.
// The link carries ONLY what is needed to pay — ref, customer, items,
// delivery and totals. No card details, no Stripe keys, no internal
// notes. Prices are NOT trusted from the link: /api/checkout re-derives
// them server-side from the product catalogue, so a tampered link
// cannot undercharge the store.

import { money, shippingFor } from "./data";
import type { Order, OrderItem } from "./admin";

export type PayLinkItem = {
  productSlug: string;
  productName: string;
  sku: string;
  configSummary: string;
  unitPrice: number;
  qty: number;
};

export type PayLinkSummary = {
  ref: string;
  name: string;
  email: string;
  company?: string;
  date: string; // ISO string (order date — delivery is counted from it)
  items: PayLinkItem[];
  subtotal: number;
  shipping: number;
  total: number;
  deliveryOptionId?: string;
  deliveryLabel?: string;
  deliveryDays?: number;
  deliveryExtra?: number;
  deliveryArrives?: string; // ISO date
  status?: string;
};

/** The order summary that goes into a payment link (no secrets). */
export function orderToPayLinkSummary(order: Order): PayLinkSummary {
  return {
    ref: order.ref,
    name: order.name,
    email: order.email,
    company: order.company || undefined,
    date: order.date,
    items: order.items.map((i: OrderItem) => ({
      productSlug: i.productSlug,
      productName: i.productName,
      sku: i.sku,
      configSummary: i.configSummary,
      unitPrice: i.unitPrice,
      qty: i.qty,
    })),
    subtotal: order.subtotal,
    shipping: order.shipping,
    total: order.total,
    deliveryOptionId: order.deliveryOptionId,
    deliveryLabel: order.deliveryLabel,
    deliveryDays: order.deliveryDays,
    deliveryExtra: order.deliveryExtra ?? 0,
    deliveryArrives: order.deliveryArrives,
    status: order.status,
  };
}

function encodeBase64Url(text: string): string {
  // UTF-8 safe base64 (btoa only handles Latin-1).
  const b64 = btoa(unescape(encodeURIComponent(text)));
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeBase64Url(encoded: string): string {
  const b64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
  return decodeURIComponent(escape(atob(padded)));
}

/** Encode an order summary for the `?o=` query param. Returns "" on failure. */
export function encodePayLinkSummary(summary: PayLinkSummary): string {
  try {
    return encodeBase64Url(JSON.stringify(summary));
  } catch {
    return "";
  }
}

/** Decode + validate a `?o=` param. Returns null when it is missing, corrupt or implausible. */
export function decodePayLinkSummary(encoded: string | null): PayLinkSummary | null {
  if (!encoded) return null;
  try {
    const parsed = JSON.parse(decodeBase64Url(encoded)) as PayLinkSummary;
    if (!parsed || typeof parsed !== "object") return null;
    if (!/^BF-\d{6}$/.test(parsed.ref ?? "")) return null;
    if (!Array.isArray(parsed.items) || parsed.items.length === 0) return null;
    for (const item of parsed.items) {
      if (!item || typeof item.productSlug !== "string" || !item.productSlug) return null;
      if (!Number.isInteger(item.qty) || item.qty < 1 || item.qty > 100000) return null;
      if (!Number.isFinite(item.unitPrice) || item.unitPrice <= 0) return null;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parsed.email ?? "")) return null;
    // Recompute the money from the items — never trust a total in the link.
    const subtotal = round2(parsed.items.reduce((s, i) => s + i.unitPrice * i.qty, 0));
    const shipping = shippingFor(subtotal);
    const deliveryExtra = Math.max(0, Number(parsed.deliveryExtra) || 0);
    return {
      ...parsed,
      subtotal,
      shipping,
      total: round2(subtotal + shipping + deliveryExtra),
      deliveryExtra,
    };
  } catch {
    return null;
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Full shareable payment link for an order, e.g. /pay/BF-835006?o=… */
export function buildPayLink(order: Order, origin?: string): string {
  const base =
    origin ??
    (typeof window !== "undefined" ? window.location.origin : "https://gleeful-rugelach-34c118.netlify.app");
  const encoded = encodePayLinkSummary(orderToPayLinkSummary(order));
  return `${base}/pay/${order.ref}${encoded ? `?o=${encoded}` : ""}`;
}

/** The arrival date for a pay-link order (order date + delivery days). */
export function payLinkArrivalDate(summary: PayLinkSummary): Date | null {
  if (summary.deliveryArrives) return new Date(summary.deliveryArrives);
  if (!summary.deliveryDays) return null;
  const d = new Date(summary.date);
  d.setDate(d.getDate() + summary.deliveryDays);
  return d;
}

export function payLinkTotalLabel(summary: PayLinkSummary): string {
  return money(summary.total);
}
