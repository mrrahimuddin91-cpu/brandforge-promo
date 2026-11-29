"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart";
import { USE_CASES } from "@/lib/data";

const NAV = [
  { href: "/lanyards", label: "Lanyards" },
  { href: "/shop/wristband", label: "Wristbands" },
  { href: "/shop/pin", label: "Pins" },
  { href: "/shop/apparel", label: "Apparel" },
  { href: "/shop/drinkware", label: "Drinkware" },
  { href: "/shop/corporate-gift", label: "Corporate Gifts" },
  { href: "/shop/bag", label: "Bags" },
  { href: "/get-a-quote", label: "Get a Quote" },
];

export default function Header() {
  const { count } = useCart();
  const router = useRouter();
  const [query, setQuery] = useState("");

  function search(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      {/* Trust bar (research §8): proof + shipping + delivery date, not a sale banner. */}
      <div className="bg-navy text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-6 gap-y-1 px-4 py-2 text-xs font-medium sm:justify-between">
          <span>Free proof + free artwork on every order</span>
          <span className="hidden md:inline">Free ground shipping over $99</span>
          <span className="hidden lg:inline">Guaranteed delivery by your event date</span>
          <a href="mailto:support@brandforgepromo.com" className="hidden underline sm:inline">
            support@brandforgepromo.com
          </a>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-forge text-lg font-black text-white">B</span>
          <span className="leading-tight">
            <span className="block text-lg font-black tracking-tight text-navy">BrandForge</span>
            <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-forge">Promo</span>
          </span>
        </Link>
        {/* Search with MOQ / from-price hints (research §3). */}
        <form onSubmit={search} className="order-3 w-full sm:order-2 sm:w-auto sm:flex-1" role="search">
          <label htmlFor="site-search" className="sr-only">
            Search products
          </label>
          <input
            id="site-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search custom lanyards, tumblers, tees… (from $0.26, min. 1)"
            className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm focus:border-navy focus:bg-white focus:outline-none"
          />
        </form>
        <div className="order-2 ml-auto flex items-center gap-3 sm:order-3 sm:ml-0">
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
      {/* Category nav */}
      <nav className="mx-auto hidden max-w-7xl items-center gap-5 px-4 pb-2 text-sm font-semibold text-slate-700 lg:flex">
        {NAV.map((item) => (
          <Link key={item.href} href={item.href} className="hover:text-forge">
            {item.label}
          </Link>
        ))}
      </nav>
      {/* Use-case nav first (research §3, §8): buyers shop by occasion, then product. */}
      <nav className="border-t border-slate-100 bg-slate-50">
        <div className="mx-auto flex max-w-7xl gap-5 overflow-x-auto px-4 py-2 text-sm font-semibold text-navy">
          <span className="shrink-0 text-slate-500">Shop by use:</span>
          {USE_CASES.map((u) => (
            <Link key={u.slug} href={`/use/${u.slug}`} className="whitespace-nowrap hover:text-forge">
              {u.name}
            </Link>
          ))}
        </div>
      </nav>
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
