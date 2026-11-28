# BrandForge Promo — Build Notes (v1, 2026-11-28)

## Decisions made (no user input required)
- Stack: Next.js 16.4.6, App Router, TypeScript, Tailwind CSS 4, React 19. No Shopify, no Medusa in v1.
- Brand: BrandForge Promo. Original navy + orange design; no copied text, photos, logos or reviews from the reference site.
- First live category: lanyards only (8 styles). Other categories are honest “coming soon” pages with a Get a Quote CTA.
- Pricing: tier prices in `lib/data.ts` are BrandForge launch pricing, anchored to each style's “from” price. They are labelled launch pricing on product pages.
- Checkout: “See Design, Pay Later” is the working flow. Stripe / Pay Now is disabled with a clear “coming soon” note; no card details are collected.
- Contact: placeholder emails sales@brandforgepromo.com / support@brandforgepromo.com, no fake street address or phone number. Replace before launch.
- Reviews: no invented customer reviews. The homepage says reviews from first orders will appear here.
- Logo upload: client-side preview only (object URL); the file is not sent anywhere in v1.

## Files / routes
- `app/page.tsx` — homepage
- `app/lanyards/page.tsx` — lanyard category; `app/lanyards/[slug]/page.tsx` — 8 product pages (generateStaticParams)
- `app/shop/[slug]/page.tsx` — coming-soon category pages
- `app/cart/page.tsx`, `app/checkout/page.tsx` — cart (localStorage) + pay-later checkout
- `app/about`, `app/faq`, `app/shipping`, `app/returns`, `app/contact`, `app/get-a-quote`
- `lib/data.ts` — products, tiers, options, categories (Medusa-replaceable data layer)
- `lib/cart.tsx` — cart context + localStorage persistence
- `components/` — Header, Footer, ProductCard, Configurator, LanyardArt (SVG placeholders)

## Verified
- `npm install`, `npm run build`, `npm run lint` — see commit message / build log for results.
- Routes verified by starting the production server and curling `/`, `/lanyards`, `/lanyards/dye-sublimation`, `/cart`, `/checkout`, `/faq`.

## Intentionally deferred
- Medusa v2 backend + admin panel
- Stripe payments (Pay Now)
- Vercel deployment (Vercel not connected yet)
- Real artwork/proof backend, email sending, form backends
- Live wristbands / pins / stickers / apparel / drinkware / can-cooler categories
- Search, reviews, accounts, reseller/drop-ship features
