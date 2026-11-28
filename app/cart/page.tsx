"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart";
import { money } from "@/lib/data";

export default function CartPage() {
  const { items, subtotal, updateQty, removeItem } = useCart();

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

  const shipping = subtotal >= 99 ? 0 : 9.99;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-black text-navy">Your cart</h1>
      <div className="mt-6 space-y-4">
        {items.map((item) => (
          <div key={item.id} className="rounded-xl border border-slate-200 p-4 sm:flex sm:items-center sm:gap-4">
            <div className="h-4 w-4 shrink-0 rounded-full" style={{ backgroundColor: item.colour }} />
            <div className="flex-1">
              <p className="font-bold text-navy">{item.productName}</p>
              <p className="text-sm text-slate-600">SKU {item.sku} · {item.configSummary}</p>
              {item.logoName && <p className="text-sm text-slate-500">Logo: {item.logoName}</p>}
              <p className="text-sm text-slate-600">{money(item.unitPrice)} each</p>
            </div>
            <div className="mt-3 flex items-center gap-2 sm:mt-0">
              <button type="button" aria-label="Decrease quantity" onClick={() => updateQty(item.id, item.qty - 1)}
                className="h-9 w-9 rounded-lg border border-slate-300 font-bold">−</button>
              <span className="w-10 text-center font-bold">{item.qty}</span>
              <button type="button" aria-label="Increase quantity" onClick={() => updateQty(item.id, item.qty + 1)}
                className="h-9 w-9 rounded-lg border border-slate-300 font-bold">+</button>
            </div>
            <p className="mt-3 font-black text-navy sm:mt-0 sm:w-24 sm:text-right">{money(item.unitPrice * item.qty)}</p>
            <button type="button" onClick={() => removeItem(item.id)} className="mt-2 text-sm font-bold text-red-600 underline sm:mt-0">
              Remove
            </button>
          </div>
        ))}
      </div>

      <div className="mt-8 ml-auto max-w-sm rounded-xl border border-slate-200 p-5">
        <div className="flex justify-between text-sm"><span>Subtotal</span><span className="font-bold">{money(subtotal)}</span></div>
        <div className="mt-2 flex justify-between text-sm">
          <span>Shipping</span>
          <span className="font-bold">{shipping === 0 ? "Free" : money(shipping)}</span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          {shipping === 0 ? "Free shipping applied (orders over $99)." : "Free shipping on orders over $99."} Final shipping is confirmed at checkout.
        </p>
        <div className="mt-3 flex justify-between border-t border-slate-200 pt-3 text-lg font-black text-navy">
          <span>Total</span><span>{money(subtotal + shipping)}</span>
        </div>
        <Link href="/checkout" className="mt-4 block rounded-lg bg-forge px-4 py-3 text-center font-bold text-white hover:bg-orange-600">
          Continue to Checkout →
        </Link>
        <Link href="/lanyards" className="mt-3 block text-center text-sm font-bold text-navy underline">
          Continue shopping
        </Link>
      </div>
    </div>
  );
}
