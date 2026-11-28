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

## v2 — Store admin (2026-11-28)
- Admin lives inside this same Next.js app at `/admin` — no extra hosting, so Netlify deploys it with the storefront.
- Login: password gate, password `brandforge-admin`, state in sessionStorage. This is a demo gate only (client-side, in code) — NOT production auth; replace with real auth + Medusa before real customer data is stored.
- Checkout now saves every "See Design, Pay Later" order to localStorage (`brandforge_orders`) with ref, date, customer, items/options, totals and status. The admin reads the same key. Orders are browser-only in v2.
- Dashboard: total orders, real revenue (samples excluded), pending proofs, in-production count, recent 5 orders.
- Orders: full table + detail, status pipeline New → Proof Sent → Proof Approved → In Production → Shipped → Delivered, plus Cancelled. Status changes persist in localStorage.
- Products: edit from-price, min qty, active/inactive for the 8 lanyards. Stored as overrides in localStorage (`brandforge_product_overrides`); the storefront applies them client-side in ProductCard and the Configurator. `lib/data.ts` remains the source of truth.
- Proofs: orders with status New / Proof Sent, with "Mark proof sent" and "Approve proof" buttons. Rules noted in the page: 5 free revisions, then $10 each; 48h auto-production on standard orders, 6h on rush ≤4 days, 1h on 2-day rush.
- Customers: derived from orders (name, email, company, order count, total spent).
- Settings: store name, contact email, free-shipping threshold, support note — saved in localStorage (`brandforge_settings`).
- Seed data: if no orders exist, 3 orders labelled SAMPLE everywhere are shown (Acme Corp, Riverside High School, Northside Nonprofit); a "Clear sample orders" button removes them. Sample revenue is never counted as real revenue.
- Live site: https://gleeful-rugelach-34c118.netlify.app/ (Netlify auto-deploys from main).

## v3 — Full product management in the admin (2026-11-28)
- One product store in `lib/admin.ts`: `ManagedProduct` (seeded from `lib/data.ts` on first load, then the admin is the source of truth in this browser, localStorage key `brandforge_products_v3`). The old v2 overrides key (`brandforge_product_overrides`) is migrated once on first v3 load and then no longer read.
- Every product field is editable in the admin: id, slug (auto-generated, unique, URL-safe), name, short name, SKU, category (8 categories), status (Active / Draft / Inactive), featured, sort order, from-price, compare-at price, min qty, tier pricing table (add/remove rows), short + full description, material, print method, lengths, widths, colours, attachments, features, best-for, specifications (key/value rows), meta title/description/keywords, OG title/description, badge, and image (client-side data URL upload, >500 KB warning, coloured placeholder fallback when none).
- `/admin/products`: table with search, category + status filters; Edit, Duplicate, Delete (confirm dialog) per row; "Add New Product" (`/admin/products/new`); "Reset to default products" (restores the 8 seeded lanyards, with confirm). Edit form at `/admin/products/[id]` in grouped sections (Basic, Pricing & Tiers, Details & Specs, SEO & Meta, Media, Visibility) with validation (name/SKU/slug required, slug unique + URL-safe, from-price > 0, min qty ≥ 1, ≥ 1 tier) and live slug/URL preview.
- Storefront reads the admin store client-side (`components/StorefrontProducts.tsx`): `/lanyards` lists Active lanyards in sort order; `/lanyards/[slug]` renders any Active lanyard in the store (seeded + admin-added) with its own specs/tiers/configurator (lengths/widths/attachments/colours/tiers come from that product); homepage Bestsellers show Active + featured lanyards; `/shop/[slug]` lists Active products in that category when any exist, otherwise the coming-soon page; non-lanyard products have a generic detail page at `/products/[slug]` (qty + tier buy box). Draft/Inactive products are hidden/unavailable; deleted products show a "not found" page.
- How an admin-added product appears on the frontend: it is saved to localStorage (`brandforge_products_v3`) on Save; every storefront list/detail page loads that key on the client (lazy `useState` initialiser, so the server render = seeded products and the client render = admin products) and re-reads it on `brandforge-products-changed` / `storage` events. Same browser/device only — another browser sees the seeded products until Medusa.
- Build fixes in v3: `AdminShell` and `SiteChrome` (`usePathname`) are wrapped in `<Suspense>` so dynamic admin routes prerender; `/products/[slug]` uses `export const instant = false` (Cache Components forbids `force-dynamic`).
- Verified locally: `npm run build` passed (39 pages, incl. `/admin/products/new`, `/admin/products/[id]`, `/products/[slug]`), `npm run lint` clean (0 errors, 0 warnings). Production server curled 200 on `/`, `/lanyards`, `/lanyards/dye-sublimation`, `/admin`, `/admin/products`, `/admin/products/new`, `/admin/products/dye-sublimation`, `/products/dye-sublimation`, `/shop/wristbands`, `/cart`, `/checkout`. No live-browser test of adding a product was run — the localStorage mechanism is documented here, not claimed as live-tested.

## v4 — Research-driven UI/UX redesign (2026-11-28)
- Based on `~/workspace/research_notes/usa-promo-buyer-behaviour-20261128-1021/report.md` (§§1–8). No invented reviews, client names, PPAI/ASI membership, Made-in-USA or eco claims; no vendor conversion lifts quoted as promises.
- Shared helpers in `lib/data.ts`: `FREE_SHIPPING_THRESHOLD` $99, `FLAT_SHIPPING` $9.99, `shippingFor()`, `addBusinessDays()`, `inHandsEstimate()` (earliest +4, typical +7 business days: 2–4h proof + 1–4 production days + shipping), `orderByDate()` (event − 7 business days, standard-production estimate), `USE_CASES` (5 use-cases). `lib/useToday.ts`: `useToday()` hook — dates are read client-side after mount because Cache Components forbids `new Date()` during prerender.
- Homepage (`app/page.tsx`): hero with one value prop + `EventDateTool` ("When do you need it?" → order-by date, rush via quote if too soon); trust strip (free proof / delivery by event date / free shipping over $99 / 30-day remake-or-refund); Shop by use-case FIRST (`/use/<slug>`, 5 use-cases + quote card); bestsellers with from-price always at its qty (ProductCard now shows "From $X at N+"); How it works in 3 steps with the proof gate; `SeasonalModule` (date-driven deadline: Christmas in Nov–Dec, spring trade shows Jan–Mar, summer events Apr–Jun, back-to-school Jul–Sep, fall conferences Oct); bulk/procurement CTA (Net 30 / PO on approved accounts); honest reviews wording kept.
- Header: trust bar (free proof + free artwork · free ground shipping over $99 · guaranteed delivery by event date · support email), search box (→ `/search`, new page filtering live products by name/description/category/SKU, showing MOQ/from-price), use-case nav row under the product nav.
- Product page (`ProductDetail`): honest review state ("Be the first to review", ☆☆☆☆☆, no invented reviews); from-price at max-tier qty; proof/delivery promise above the fold; image + description on top, configurator full-width below; server-rendered tier table (indexable); accordions for Details & specs, Decoration & print area, Production & shipping, Reviews, FAQs.
- Configurator v4 (`components/Configurator.tsx`): 7-step order (colour/size → quantity → logo/text → decoration → preview/proof → delivery date → all-in price), sticky preview on desktop, tier pills + "next tier saves $X" (per-unit saving + total at next tier), logo upload with inline low-res warning (<300px) and free-artwork escape hatch, print location, delivery-date picker (in-hands date → order-by deadline; too-soon → rush via quote, no invented rush price), all-in total breakdown (products + artwork/setup $0 included + shipping + tax note) BEFORE Add to Cart, pre-filled Request a Quote, trust lines under CTA, Save design (localStorage) / Email me this design (mailto with summary) / Copy design link (cross-device handoff, labelled browser-only), sticky mobile bottom bar with live total + Add to Cart.
- Generic buy box (non-lanyards) got the same all-in total, delivery-date picker and pre-filled quote link.
- Cart: free-shipping progress bar ("You're $X away"), per-line proof/delivery note, all-in total, Email me this cart.
- Checkout v4: guest by default, 3 steps on one page (1 cart review → 2 shipping + delivery date → 3 payment), 7 fields for a domestic order (name, email, company, street, city, state, ZIP) + event date + Net 30/PO checkbox (saved on the order as `deliveryDate` / `poRequested` in `lib/admin.ts`); all-in total + due-now $0.00 visible in the sticky summary from the start; Stripe Pay Now still disabled; payment logos + SSL + guarantee beside the submit button. Note: the checkout form renders client-side when the cart is non-empty; server render shows the empty-cart state (pre-existing v1 behaviour) — the form text was verified in the built client JS chunks.
- Verified locally: `npm run build` passed (46 pages incl. `/use/[slug]`, `/search`), `npm run lint` clean. Production server curled 200 on `/`, `/lanyards`, `/lanyards/dye-sublimation`, `/lanyards/woven`, `/use/trade-shows-events`, `/use/schools-teams`, `/search?q=lanyard`, `/admin`, `/admin/products`, `/cart`, `/checkout`, `/get-a-quote`, `/shop/wristbands`, `/products/dye-sublimation`. Homepage HTML contains the date tool, use-case section and price-at-qty; PDP HTML contains the honest review line, all-in total and delivery date. No live-browser test of adding a product / completing checkout was run.
- Build fixes in v4: `new Date()` in client components broke prerender (Cache Components) — fixed with the `useToday()` hook; `useToday` had to live in its own client file because `lib/data.ts` is imported by server components; Configurator `event` Date moved into `useMemo` for the React Compiler lint rules.

## Intentionally deferred (after v4)
- Medusa v2 backend — replaces browser storage with Postgres, real auth, server orders, email sending; makes admin-added products visible to every visitor, not just this browser
- Stripe payments (Pay Now)
- Real artwork/proof backend, email sending, form backends
- Live wristbands / pins / stickers / apparel / drinkware / can-cooler categories (admin can already add products in those categories; they appear on /shop/[slug] and /products/[slug])
- Search, reviews, accounts, reseller/drop-ship features
