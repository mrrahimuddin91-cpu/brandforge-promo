import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-16 bg-navy text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-4">
        <div>
          <p className="text-lg font-black text-white">BrandForge Promo</p>
          <p className="mt-2 text-sm leading-relaxed">
            Custom promotional products for US teams, schools, nonprofits and
            businesses. Design it online, approve a free proof, and we produce
            and ship it.
          </p>
          <p className="mt-4 text-sm">
            Email: <a className="text-white underline" href="mailto:sales@brandforgepromo.com">sales@brandforgepromo.com</a>
            <br />
            Support: <a className="text-white underline" href="mailto:support@brandforgepromo.com">support@brandforgepromo.com</a>
          </p>
        </div>
        <div>
          <p className="font-bold text-white">Shop</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/lanyards" className="hover:text-white">Lanyards</Link></li>
            <li><Link href="/shop/wristband" className="hover:text-white">Wristbands</Link></li>
            <li><Link href="/shop/pin" className="hover:text-white">Pins</Link></li>
            <li><Link href="/shop/stationery" className="hover:text-white">Stationery</Link></li>
            <li><Link href="/shop/apparel" className="hover:text-white">Apparel</Link></li>
            <li><Link href="/shop/drinkware" className="hover:text-white">Drinkware</Link></li>
            <li><Link href="/shop/corporate-gift" className="hover:text-white">Corporate Gifts</Link></li>
            <li><Link href="/shop/bag" className="hover:text-white">Bags</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-bold text-white">Help</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/faq" className="hover:text-white">FAQ</Link></li>
            <li><Link href="/shipping" className="hover:text-white">Shipping</Link></li>
            <li><Link href="/returns" className="hover:text-white">Returns &amp; Remakes</Link></li>
            <li><Link href="/get-a-quote" className="hover:text-white">Get a Quote</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact Us</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-bold text-white">Company</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/admin" className="hover:text-white">Admin</Link></li>
            <li><Link href="/about" className="hover:text-white">About Us</Link></li>
            <li><Link href="/lanyards" className="hover:text-white">Bestsellers</Link></li>
            <li><Link href="/checkout" className="hover:text-white">See Design, Pay Later</Link></li>
          </ul>
          <p className="mt-4 text-xs leading-relaxed text-slate-400">
            Online-first US supplier. We ship to all 50 states. Prices shown
            are launch pricing and may change with quantity and options.
          </p>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            Payment: See Design, Pay Later · Net 30 / PO on approved business
            orders (via quote) · Card payments coming soon.
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-slate-400">
        © 2026 BrandForge Promo. All rights reserved.
      </div>
    </footer>
  );
}
