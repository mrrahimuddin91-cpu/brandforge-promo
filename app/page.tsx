import Link from "next/link";
import { SHOP_CATEGORIES, USE_CASES } from "@/lib/data";
import { BestsellerGrid } from "@/components/StorefrontProducts";
import LanyardArt from "@/components/LanyardArt";
import EventDateTool from "@/components/EventDateTool";
import SeasonalModule from "@/components/SeasonalModule";

const VALUE_PROPS = [
  { title: "Lowest prices", text: "Tier pricing that falls as you order more — see your price, at your quantity, before checkout." },
  { title: "Free digital proof", text: "See your design before anything prints. Pay only after you approve it." },
  { title: "Free shipping over $99", text: "Free ground shipping on orders over $99, tracked to all 50 states." },
  { title: "Delivery by your date", text: "Tell us your event date and we show the order-by date — production starts only after proof approval." },
  { title: "Low minimums", text: "Many styles start at just 1 piece — order a sample, then scale up." },
  { title: "Real support", text: "Email and chat with people who know promo products — and free artwork help." },
];

const STEPS = [
  { n: "1", title: "Upload your logo", text: "Pick a product, choose colours and options, upload your logo or text. Free artwork help if you need it." },
  { n: "2", title: "Approve your free proof", text: "Our art team sends a digital proof in 2–4 business hours. Up to 5 revisions free — nothing prints until you say yes." },
  { n: "3", title: "We print & deliver by your date", text: "Production starts on approval — 1–4 business days — and ships tracked, in hand by your event date." },
];

const FAQS = [
  { q: "How does the free proof work?", a: "After you submit an order, we email a digital proof of your design. You can request changes — up to 5 revisions are free — and nothing goes into production until you approve it." },
  { q: "What is the minimum order?", a: "It depends on the style. Many lanyards start at just 1 piece, woven and tubular at 20, reflective at 100. Each product page shows its minimum." },
  { q: "How fast will my order arrive?", a: "Lanyards typically take 1–4 business days in production after proof approval, plus shipping time. Rush production is available on most styles — request it in a quote." },
  { q: "Can I order a sample first?", a: "Yes. Because many styles start at 1 piece, you can order a single item to check quality before a larger run." },
  { q: "What file should I send for my logo?", a: "Vector files (AI, EPS, PDF) print sharpest. High-resolution PNG or JPG at 300 DPI also works — our art team will flag any file that needs work." },
  { q: "Can I pay by PO or Net 30?", a: "Yes, for approved business, school and government orders. Tick “Net 30 / pay by PO” at checkout or on the quote form and we will invoice you." },
];

export default function Home() {
  return (
    <div>
      {/* Hero — one value prop + event-date tool (research §8). */}
      <section className="bg-navy text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 lg:grid-cols-2 lg:py-20">
          <div>
            <p className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-orange-300">
              Custom promotional products · Made for US teams
            </p>
            <h1 className="mt-4 text-4xl font-black leading-tight sm:text-5xl">
              Put your brand on something people actually keep.
            </h1>
            <p className="mt-4 max-w-xl text-lg text-slate-300">
              Custom lanyards, wristbands, pins, stickers and more — designed
              online in minutes, proofed free, and delivered by your event date.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/lanyards" className="rounded-lg bg-forge px-6 py-3 font-bold text-white hover:bg-orange-600">
                Shop Lanyards — from $0.26 at 1,000+
              </Link>
              <Link href="/get-a-quote" className="rounded-lg border border-white/40 px-6 py-3 font-bold text-white hover:bg-white/10">
                Get a Free Quote
              </Link>
            </div>
            <p className="mt-4 text-sm text-slate-400">
              No account needed to start · Free proof · Pay after you approve · No card needed
            </p>
          </div>
          <div>
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-white">
              <LanyardArt colour="#2563eb" label="Custom dye sublimation lanyard" className="h-64 w-full sm:h-80" />
              <div className="flex items-center justify-between px-5 py-4 text-navy">
                <div>
                  <p className="font-black">Dye Sublimation Lanyards</p>
                  <p className="text-sm text-slate-600">Full colour, edge to edge · Min. 1 · From $0.26 at 1,000+</p>
                </div>
                <Link href="/lanyards/dye-sublimation" className="rounded-lg bg-navy px-4 py-2 text-sm font-bold text-white">
                  Customize →
                </Link>
              </div>
            </div>
          </div>
        </div>
        {/* Event-date tool, right under the hero. */}
        <div className="mx-auto max-w-7xl px-4 pb-10">
          <EventDateTool />
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-6 text-center sm:grid-cols-2 lg:grid-cols-4">
          <p className="text-sm font-bold text-navy">✓ Free proof before production</p>
          <p className="text-sm font-bold text-navy">✓ Delivery by your event date</p>
          <p className="text-sm font-bold text-navy">✓ Free shipping over $99</p>
          <p className="text-sm font-bold text-navy">✓ 30-day remake-or-refund</p>
        </div>
      </section>

      {/* Shop by use-case FIRST (research §3, §8). */}
      <section className="mx-auto max-w-7xl px-4 py-12">
        <h2 className="text-2xl font-black text-navy">Shop by use</h2>
        <p className="mt-1 text-slate-600">Start with the occasion — we will show the products that fit it.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {USE_CASES.map((u) => (
            <Link key={u.slug} href={`/use/${u.slug}`} className="rounded-xl border border-slate-200 p-5 transition hover:border-forge hover:shadow-md">
              <h3 className="font-bold text-navy">{u.name}</h3>
              <p className="mt-1 text-sm text-slate-600">{u.note}</p>
              <p className="mt-3 text-sm font-bold text-forge">Shop for {u.name.toLowerCase()} →</p>
            </Link>
          ))}
          <Link href="/get-a-quote" className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 transition hover:border-forge">
            <h3 className="font-bold text-navy">Something else?</h3>
            <p className="mt-1 text-sm text-slate-600">A custom shape, a big run, a tight deadline — tell us and we will quote it within one business day.</p>
            <p className="mt-3 text-sm font-bold text-forge">Get a free quote →</p>
          </Link>
        </div>
      </section>

      {/* Bestsellers — from-price always with its quantity (research §4, §8). */}
      <section className="bg-slate-50 py-12">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="text-2xl font-black text-navy">Bestselling lanyards</h2>
          <p className="mt-1 text-slate-600">The styles our customers order first — every price shown with the quantity it applies to.</p>
          <BestsellerGrid />
          <div className="mt-6 text-center">
            <Link href="/lanyards" className="inline-block rounded-lg bg-navy px-6 py-3 font-bold text-white">
              View all 8 lanyard styles →
            </Link>
          </div>
        </div>
      </section>

      {/* How it works — 3 steps with the proof gate (research §6, §8). */}
      <section className="mx-auto max-w-7xl px-4 py-12">
        <h2 className="text-2xl font-black text-navy">How it works</h2>
        <p className="mt-1 text-slate-600">Three steps. No production until you approve your proof.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="rounded-xl border border-slate-200 p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forge text-lg font-black text-white">{s.n}</span>
              <h3 className="mt-3 font-bold text-navy">{s.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{s.text}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm text-slate-600">
          Paying later? <Link href="/checkout" className="font-bold text-forge underline">See Design, Pay Later</Link> means
          you pay nothing until your proof is approved.
        </p>
      </section>

      {/* Seasonal / deadline module (research §1, §8). */}
      <SeasonalModule />

      {/* Shop by product */}
      <section className="mx-auto max-w-7xl px-4 pb-12">
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-black text-navy">Shop by product</h2>
          <Link href="/lanyards" className="text-sm font-bold text-forge">Lanyards are live now →</Link>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SHOP_CATEGORIES.map((c) => (
            <Link
              key={c.slug}
              href={c.live ? "/lanyards" : `/shop/${c.slug}`}
              className="rounded-xl border border-slate-200 p-5 transition hover:border-forge hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-navy">{c.name}</h3>
                {c.live ? (
                  <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-700">Live</span>
                ) : (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700">Coming soon</span>
                )}
              </div>
              <p className="mt-1 text-sm font-semibold text-slate-500">{c.tagline}</p>
              <p className="mt-2 text-sm text-slate-600">{c.description}</p>
              <p className="mt-3 text-sm font-bold text-navy">{c.fromPrice} · {c.minQty}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Value props */}
      <section className="mx-auto max-w-7xl px-4 pb-12">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {VALUE_PROPS.map((v) => (
            <div key={v.title} className="rounded-xl border border-slate-200 p-5">
              <h3 className="font-bold text-navy">{v.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{v.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Bulk / procurement CTA (research §2, §8). */}
      <section className="mx-auto max-w-7xl px-4 pb-12">
        <div className="rounded-2xl bg-cream p-6 sm:p-8">
          <h2 className="text-2xl font-black text-navy">Ordering for your team, school or company?</h2>
          <p className="mt-2 max-w-3xl text-slate-700">
            Large runs, multi-address delivery, size splits, or a purchase order?
            Get a written quote within one business day — and ask about Net 30
            terms for approved business, school and government buyers.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/get-a-quote" className="rounded-lg bg-forge px-6 py-3 font-bold text-white hover:bg-orange-600">
              Request a bulk quote →
            </Link>
            <Link href="/faq" className="rounded-lg border border-navy px-6 py-3 font-bold text-navy hover:bg-white">
              How bulk ordering works
            </Link>
          </div>
        </div>
      </section>

      {/* Trust / reviews — honest (research §5). */}
      <section className="bg-cream py-12">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="text-2xl font-black text-navy">Built on trust, not surprises</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div className="rounded-xl bg-white p-5 shadow-sm">
              <h3 className="font-bold text-navy">You approve the proof first</h3>
              <p className="mt-1 text-sm text-slate-600">No production until you have seen the design and said yes. That is the whole point of the free proof.</p>
            </div>
            <div className="rounded-xl bg-white p-5 shadow-sm">
              <h3 className="font-bold text-navy">If it&apos;s our mistake, we fix it</h3>
              <p className="mt-1 text-sm text-slate-600">Defects, our errors or non-delivery are remade or refunded. Report any problem within 30 days of delivery.</p>
            </div>
            <div className="rounded-xl bg-white p-5 shadow-sm">
              <h3 className="font-bold text-navy">Customer reviews are coming</h3>
              <p className="mt-1 text-sm text-slate-600">BrandForge Promo is a new store. Reviews from our first orders will appear here — we will not invent them.</p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-12">
        <h2 className="text-2xl font-black text-navy">Frequently asked questions</h2>
        <div className="mt-6 space-y-4">
          {FAQS.map((f) => (
            <details key={f.q} className="rounded-xl border border-slate-200 p-4">
              <summary className="cursor-pointer font-bold text-navy">{f.q}</summary>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-slate-600">
          Still unsure? <Link href="/contact" className="font-bold text-forge underline">Contact us</Link> or <Link href="/faq" className="font-bold text-forge underline">read the full FAQ</Link>.
        </p>
      </section>
    </div>
  );
}
