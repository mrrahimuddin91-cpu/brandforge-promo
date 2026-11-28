import Link from "next/link";
import { LANYARDS, SHOP_BY_USE, SHOP_CATEGORIES } from "@/lib/data";
import ProductCard from "@/components/ProductCard";
import LanyardArt from "@/components/LanyardArt";

const VALUE_PROPS = [
  { title: "Lowest prices", text: "Tier pricing that falls as you order more — see your price before checkout." },
  { title: "Free digital proof", text: "See your design before anything prints. Pay only after you approve it." },
  { title: "Free shipping over $99", text: "Fast, tracked shipping to all 50 states." },
  { title: "Fast rush", text: "Lanyards in 1–4 business days, with rush options when the event can't wait." },
  { title: "Low minimums", text: "Many styles start at just 1 piece — order a sample, then scale up." },
  { title: "Real support", text: "Phone, email and chat with people who know promo products." },
];

const STEPS = [
  { n: "1", title: "Customize", text: "Pick a product, choose colours and options, upload your logo." },
  { n: "2", title: "Free proof", text: "Our art team sends a digital proof in 2–4 business hours." },
  { n: "3", title: "Approve & pay", text: "Request changes or approve — with See Design, Pay Later you pay after approval." },
  { n: "4", title: "We produce & ship", text: "Production starts on approval, with tracking emailed when it ships." },
];

const FAQS = [
  { q: "How does the free proof work?", a: "After you submit an order, we email a digital proof of your design. You can request changes — up to 5 revisions are free — and nothing goes into production until you approve it." },
  { q: "What is the minimum order?", a: "It depends on the style. Many lanyards start at just 1 piece, woven and tubular at 20, reflective at 100. Each product page shows its minimum." },
  { q: "How fast will my order arrive?", a: "Lanyards typically take 1–4 business days in production after proof approval, plus shipping time. Rush production is available on most styles." },
  { q: "Can I order a sample first?", a: "Yes. Because many styles start at 1 piece, you can order a single item to check quality before a larger run." },
  { q: "What file should I send for my logo?", a: "Vector files (AI, EPS, PDF) print sharpest. High-resolution PNG or JPG at 300 DPI also works — our art team will flag any file that needs work." },
];

export default function Home() {
  return (
    <div>
      {/* Hero */}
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
              online in minutes, proofed free, and shipped fast to all 50 states.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/lanyards" className="rounded-lg bg-forge px-6 py-3 font-bold text-white hover:bg-orange-600">
                Shop Lanyards — from $0.26
              </Link>
              <Link href="/get-a-quote" className="rounded-lg border border-white/40 px-6 py-3 font-bold text-white hover:bg-white/10">
                Get a Free Quote
              </Link>
            </div>
            <p className="mt-4 text-sm text-slate-400">
              No account needed to start · Free proof · Pay after you approve
            </p>
          </div>
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-white">
            <LanyardArt colour="#2563eb" label="Custom dye sublimation lanyard" className="h-64 w-full sm:h-80" />
            <div className="flex items-center justify-between px-5 py-4 text-navy">
              <div>
                <p className="font-black">Dye Sublimation Lanyards</p>
                <p className="text-sm text-slate-600">Full colour, edge to edge · Min. 1</p>
              </div>
              <Link href="/lanyards/dye-sublimation" className="rounded-lg bg-navy px-4 py-2 text-sm font-bold text-white">
                Customize →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Value props */}
      <section className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {VALUE_PROPS.map((v) => (
            <div key={v.title} className="rounded-xl border border-slate-200 p-5">
              <h3 className="font-bold text-navy">{v.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{v.text}</p>
            </div>
          ))}
        </div>
      </section>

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

      {/* Bestsellers */}
      <section className="bg-slate-50 py-12">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="text-2xl font-black text-navy">Bestselling lanyards</h2>
          <p className="mt-1 text-slate-600">The styles our customers order first — every one with a live price calculator.</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {LANYARDS.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
          <div className="mt-6 text-center">
            <Link href="/lanyards" className="inline-block rounded-lg bg-navy px-6 py-3 font-bold text-white">
              View all 8 lanyard styles →
            </Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 py-12">
        <h2 className="text-2xl font-black text-navy">How it works</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-4">
          {STEPS.map((s) => (
            <div key={s.n} className="rounded-xl border border-slate-200 p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forge text-lg font-black text-white">{s.n}</span>
              <h3 className="mt-3 font-bold text-navy">{s.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Shop by use */}
      <section className="mx-auto max-w-7xl px-4 pb-12">
        <h2 className="text-2xl font-black text-navy">Shop by use</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SHOP_BY_USE.map((u) => (
            <Link key={u.name} href={`/get-a-quote?use=${encodeURIComponent(u.name)}`} className="rounded-xl border border-slate-200 p-5 transition hover:border-forge hover:shadow-md">
              <h3 className="font-bold text-navy">{u.name}</h3>
              <p className="mt-1 text-sm text-slate-600">{u.note}</p>
              <p className="mt-3 text-sm font-bold text-forge">Get a quote →</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Trust / reviews */}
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
