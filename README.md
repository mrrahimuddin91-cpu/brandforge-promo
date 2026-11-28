# BrandForge Promo

Custom promotional products for US teams, schools, nonprofits and businesses —
custom lanyards, wristbands, pins, stickers, apparel, drinkware and corporate gifts.
Fully custom storefront built with Next.js 16 (App Router, TypeScript, Tailwind CSS).

## What works in v1

- Homepage: hero, value props, shop by product, bestselling lanyards, how it works, shop by use, trust section, FAQ.
- Lanyards: category page + 8 live product pages with specs and tier pricing.
- Working product configurator on every lanyard page: length, width, attachment,
  band colour, imprint colour, custom text, logo upload (client-side preview only),
  quantity with live tier pricing, minimum-quantity enforcement, add to cart.
- Cart: client-side, persisted in `localStorage`, quantity editing, subtotal,
  free shipping over $99.
- Checkout: **See Design, Pay Later** flow — collect name/email, show a
  confirmation that a free proof will be emailed in 2–4 business hours, no payment taken.
  **Pay Now with Stripe** (v5) — works when `STRIPE_SECRET_KEY` is set in the Netlify
  environment variables; the buyer is sent to Stripe's hosted checkout (cards, Apple Pay,
  Google Pay). No card details are ever collected on this site. Admin → Settings → Payments
  shows the connection status and where to put the key; the secret key is never stored in
  the admin (see BUILD-NOTES.md).
- Delivery options (v5): Admin → Delivery sets speeds — Standard 10 days free,
  Standard 7 days free, Express 5 days +$14.99, Rush 3 days +$29.99 by default. The
  delivery date is always counted from today; the extra charge is added once per order
  and shown in the configurator, cart and checkout totals.
- Supporting pages: About, FAQ, Shipping, Returns, Contact, Get a Quote
  (forms show a success state; nothing is sent to a server yet).
- Other categories (wristbands, pins, stickers, apparel, drinkware, can coolers,
  corporate gifts) have honest “coming soon” pages with a quote CTA.

Product data lives in `lib/data.ts` (local data layer, structured so a Medusa v2
backend can replace it later). Tier prices are BrandForge launch pricing.

## How to run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm run lint
```

## Roadmap

1. **v1 (this build):** Next.js storefront, lanyard configurator, cart, pay-later checkout.
2. **v2:** Medusa v2 backend + admin (products, orders, proof statuses).
   Stripe payments landed in v5 (server-side, key in Netlify env var).
3. **v3:** Wristbands, pins, stickers, drinkware and can coolers as live categories
   using the same configurator; Vercel deployment.
4. **Later:** Real artwork/proof backend, email sending, search, reviews, reseller accounts.

## Notes

- All copy and artwork are original. Product illustrations are inline SVG placeholders.
- Contact placeholders use `sales@brandforgepromo.com` / `support@brandforgepromo.com`.
  Replace with real contact details before launch.
