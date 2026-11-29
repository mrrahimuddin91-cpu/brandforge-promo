"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart";
import { FREE_SHIPPING_THRESHOLD, formatShortDate, money, shippingFor } from "@/lib/data";
import { deliveryDateFor } from "@/lib/delivery";
import { useToday } from "@/lib/useToday";

export default function CartPage() {
  const { items, subtotal, deliveryExtra, deliveryOption, updateQty, removeItem } = useCart();
  const today = useToday();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-3xl font-black text-navy">Your cart is empty</h1>
        <p className="mt-3 text-slate-600">Start with our bestselling lanyards — many styles start at just 1 piece.</p>
        <Link href="/lanyards" className="mt-6 inline-block rounded-lg bg-forge px-6 py-3 font-bold text-white">
          Shop Lanyards →
        </Link>
      </div>
    );
  }

  const shipping = shippingFor(subtotal);
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));
  const allInTotal = subtotal + deliveryExtra + shipping;
  const deliveryArrives =
    deliveryOption && today
      ? deliveryDateFor({ id: deliveryOption.id, label: deliveryOption.label, days: deliveryOption.days, extraCharge: deliveryOption.extraCharge, active: true, isDefault: false }, today)
      : null;

  const cartSummary = items
    .map((i) => `${i.qty} × ${i.productName} (${i.sku}) — ${i.configSummary} — ${money(i.unitPrice * i.qty)}`)
    .join("\n");
  const emailHref = `mailto:?subject=${encodeURIComponent("My BrandForge cart")}&body=${encodeURIComponent(
    `My BrandForge Promo cart:\n\n${cartSummary}\n\nSubtotal ${money(subtotal)} · Delivery ${deliveryOption ? `${deliveryOption.label} (${deliveryOption.days} days${deliveryExtra > 0 ? `, +${money(deliveryExtra)}` : ", free"})` : "Standard"} · Shipping ${shipping === 0 ? "free" : money(shipping)} · Total ${money(allInTotal)}\n\n(Cart saved in this browser — emailing it to yourself lets you finish on another device.)`,
  )}`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-black text-navy">Your cart</h1>
      <p className="mt-2 text-slate-600">
        Guest checkout — no account needed. Every line gets a free proof before
        production.
      </p>

      {/* Free-shipping progress (research §4): a threshold bar, not a footnote. */}
      <div className="mt-6 rounded-xl border border-slate-200 p-4">
        {remaining > 0 ? (
          <p className="text-sm font-bold text-navy">
            You&apos;re {money(remaining)} away from free shipping
          </p>
        ) : (
          <p className="text-sm font-bold text-green-700">✓ Free shipping applied (orders over $99).</p>
        )}
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full rounded-full bg-forge" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {items.map((item) => (
          <div key={item.id} className="rounded-xl border border-slate-200 p-4 sm:flex sm:items-center sm:gap-4">
            <div className="h-4 w-4 shrink-0 rounded-full" style={{ backgroundColor: item.colour }} />
            <div className="flex-1">
              <p className="font-bold text-navy">{item.productName}</p>
              <p className="text-sm text-slate-600">SKU {item.sku} · {item.configSummary}</p>
              {item.logoName && <p className="text-sm text-slate-500">Logo: {item.logoName}</p>}
              <p className="text-sm text-slate-600">{money(item.unitPrice)} each</p>
              <p className="mt-1 text-xs font-semibold text-slate-700">
                {item.deliveryLabel
                  ? `Delivery: ${item.deliveryLabel} — ${item.deliveryDays} days${today && item.deliveryDays ? `, arrives ${formatShortDate(deliveryDateFor({ id: item.deliveryOptionId ?? "", label: item.deliveryLabel, days: item.deliveryDays, extraCharge: item.deliveryExtra ?? 0, active: true, isDefault: false }, today))}` : ""}${item.deliveryExtra ? ` (+${money(item.deliveryExtra)})` : " (free)"}`
                  : "Delivery: Standard (10 days) — free"}
              </p>
              <p className="mt-1 text-xs font-semibold text-green-700">
                Free proof before production · Delivery by your event date — confirm it at checkout
              </p>
            </div>
            <div className="mt-3 flex items-center gap-2 sm:mt-0">
              <button type="button" aria-label="Decrease quantity" onClick={() => updateQty(item.id, item.qty - 1)}
                className="cursor-pointer h-9 w-9 rounded-lg border border-slate-300 font-bold">−</button>
              <span className="w-10 text-center font-bold">{item.qty}</span>
              <button type="button" aria-label="Increase quantity" onClick={() => updateQty(item.id, item.qty + 1)}
                className="cursor-pointer h-9 w-9 rounded-lg border border-slate-300 font-bold">+</button>
            </div>
            <p className="mt-3 font-black text-navy sm:mt-0 sm:w-24 sm:text-right">{money(item.unitPrice * item.qty)}</p>
            <button type="button" onClick={() => removeItem(item.id)} className="cursor-pointer mt-2 text-sm font-bold text-red-600 underline sm:mt-0">
              Remove
            </button>
          </div>
        ))}
      </div>

      <div className="mt-8 ml-auto max-w-sm rounded-xl border border-slate-200 p-5">
        <div className="flex justify-between text-sm"><span>Subtotal</span><span className="font-bold">{money(subtotal)}</span></div>
        {deliveryOption && (
          <div className="mt-2 flex justify-between text-sm">
            <span>
              Delivery — {deliveryOption.label} ({deliveryOption.days} days
              {deliveryArrives ? `, arrives ${formatShortDate(deliveryArrives)}` : ""})
            </span>
            <span className="font-bold">{deliveryExtra === 0 ? "Free" : money(deliveryExtra)}</span>
          </div>
        )}
        <div className="mt-2 flex justify-between text-sm">
          <span>Shipping</span>
          <span className="font-bold">{shipping === 0 ? "Free" : money(shipping)}</span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Artwork &amp; setup included ($0). Delivery extra is charged once per order, using the fastest delivery you picked. Tax is calculated at checkout.
        </p>
        <div className="mt-3 flex justify-between border-t border-slate-200 pt-3 text-lg font-black text-navy">
          <span>All-in total</span><span>{money(allInTotal)}</span>
        </div>
        <Link href="/checkout" className="mt-4 block rounded-lg bg-forge px-4 py-3 text-center font-bold text-white hover:bg-orange-600">
          Continue to Checkout →
        </Link>
        <Link href="/lanyards" className="mt-3 block text-center text-sm font-bold text-navy underline">
          Continue shopping
        </Link>
        <a href={emailHref} className="mt-2 block text-center text-sm font-bold text-navy underline">
          Email me this cart
        </a>
        <p className="mt-4 text-center text-xs text-slate-600">
          Free proof · Delivery guarantee · 30-day remake-or-refund ·{" "}
          <a href="mailto:support@brandforgepromo.com" className="font-bold underline">support@brandforgepromo.com</a>
        </p>
      </div>
    </div>
  );
}
