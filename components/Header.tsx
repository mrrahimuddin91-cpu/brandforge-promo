"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart";

const NAV = [
  { href: "/lanyards", label: "Lanyards" },
  { href: "/shop/wristbands", label: "Wristbands" },
  { href: "/shop/pins", label: "Pins" },
  { href: "/shop/stickers", label: "Stickers" },
  { href: "/shop/apparel", label: "Apparel" },
  { href: "/shop/drinkware", label: "Drinkware" },
  { href: "/get-a-quote", label: "Get a Quote" },
];

export default function Header() {
  const { count } = useCart();
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="bg-navy text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-6 gap-y-1 px-4 py-2 text-xs font-medium sm:justify-between">
          <span>Free digital proof on every order — see it before you pay</span>
          <span className="hidden sm:inline">Free shipping on orders over $99 · Ships to all 50 states</span>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-forge text-lg font-black text-white">B</span>
          <span className="leading-tight">
            <span className="block text-lg font-black tracking-tight text-navy">BrandForge</span>
            <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-forge">Promo</span>
          </span>
        </Link>
        <nav className="ml-4 hidden flex-1 items-center gap-5 text-sm font-semibold text-slate-700 lg:flex">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="hover:text-forge">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3 lg:ml-0">
          <Link href="/faq" className="hidden text-sm font-semibold text-slate-700 hover:text-forge md:inline">
            Help
          </Link>
          <Link
            href="/cart"
            className="relative rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-navy hover:border-navy"
          >
            Cart
            {count > 0 && (
              <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-forge px-1 text-xs font-bold text-white">
                {count}
              </span>
            )}
          </Link>
          <Link href="/lanyards" className="rounded-lg bg-forge px-4 py-2 text-sm font-bold text-white hover:bg-orange-600">
            Shop Lanyards
          </Link>
        </div>
      </div>
      <nav className="flex gap-4 overflow-x-auto border-t border-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 lg:hidden">
        {NAV.map((item) => (
          <Link key={item.href} href={item.href} className="whitespace-nowrap hover:text-forge">
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
