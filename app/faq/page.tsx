export const metadata = { title: "FAQ — BrandForge Promo" };

const FAQS = [
  { q: "How can I place an order?", a: "Choose a product, customize it in the configurator (size, colour, attachment, logo), add it to your cart, and check out. At checkout you can choose “See Design, Pay Later” — we send a free proof first and you pay only after approving it." },
  { q: "Can I see a proof before I pay?", a: "Yes. Every order includes a free digital proof, emailed within 2–4 business hours. Up to 5 revisions are free. Nothing goes into production until you approve the design." },
  { q: "What is the minimum order quantity?", a: "It depends on the style. Many lanyards start at 1 piece, woven and tubular at 20, two-tone at 50 and reflective at 100. Each product page shows its minimum." },
  { q: "How long will my order take?", a: "Lanyards typically take 1–4 business days in production after proof approval, plus shipping time. Rush production is available on most styles. Total time is counted in business days from proof approval." },
  { q: "What file format should I send for my logo?", a: "Vector files (AI, EPS, PDF) give the sharpest print. High-resolution PNG or JPG at 300 DPI also works. Our art team will tell you if a file needs more work." },
  { q: "What payment methods do you accept?", a: "In this first version, checkout uses “See Design, Pay Later” — no card is charged at order time. Card payments via Stripe are coming soon. Schools, government and nonprofits can also ask about purchase orders." },
  { q: "Do you ship to all 50 states?", a: "Yes. We ship custom products across the United States. Shipping is free on orders over $99; otherwise a flat $9.99 applies in this version." },
  { q: "What if something is wrong with my order?", a: "Tell us within 30 days of delivery with photos and your order number. If the problem is a defect, our error or non-delivery, we remake it or refund you. See the Returns page for the full policy." },
  { q: "Can I get a sample first?", a: "Yes — many styles start at 1 piece, so you can order a single item to check quality before a larger run." },
  { q: "Do you offer discounts for large orders?", a: "Yes. Tier pricing is built into every product page — the more you order, the less you pay per piece. For very large runs, request a quote." },
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-3xl font-black text-navy sm:text-4xl">Frequently Asked Questions</h1>
      <p className="mt-3 text-slate-600">Still stuck? Email <a className="font-bold text-forge underline" href="mailto:support@brandforgepromo.com">support@brandforgepromo.com</a>.</p>
      <div className="mt-8 space-y-4">
        {FAQS.map((f) => (
          <details key={f.q} className="rounded-xl border border-slate-200 p-4">
            <summary className="cursor-pointer font-bold text-navy">{f.q}</summary>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
