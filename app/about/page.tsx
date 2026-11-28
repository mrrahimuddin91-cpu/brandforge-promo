export const metadata = { title: "About Us — BrandForge Promo" };

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-3xl font-black text-navy sm:text-4xl">About BrandForge Promo</h1>
      <p className="mt-4 text-lg leading-relaxed text-slate-700">
        BrandForge Promo is a new, online-first supplier of custom promotional
        products for the United States. We started with the product teams use
        most — custom lanyards — and we are adding wristbands, pins, stickers,
        apparel, drinkware and corporate gifts one category at a time, done
        properly rather than all at once.
      </p>
      <p className="mt-4 leading-relaxed text-slate-700">
        Our model is simple: design it yourself online, see a free digital
        proof before anything is produced, approve it, and we make and ship
        it. No minimum-order hassle on many styles, honest tier pricing that
        falls as you order more, and real people on email and chat when you
        need help.
      </p>
      <h2 className="mt-8 text-2xl font-black text-navy">What we believe</h2>
      <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-700">
        <li><strong>Proof before payment.</strong> You should never pay for a design you have not seen.</li>
        <li><strong>Small orders matter.</strong> A 25-piece order for a classroom deserves the same care as a 10,000-piece conference run.</li>
        <li><strong>Price should be visible.</strong> Tier pricing is shown on the product page, not hidden behind a phone call.</li>
        <li><strong>Do one thing well, then the next.</strong> Lanyards first, then the rest of the catalogue.</li>
      </ul>
      <h2 className="mt-8 text-2xl font-black text-navy">Who we serve</h2>
      <p className="mt-4 leading-relaxed text-slate-700">
        Conferences and trade shows, schools and universities, sports teams,
        nonprofits and fundraisers, hospitals and offices, and any business
        that wants its brand on something people keep. We ship to all 50 states.
      </p>
      <p className="mt-6 text-slate-600">
        Questions? Email <a className="font-bold text-forge underline" href="mailto:sales@brandforgepromo.com">sales@brandforgepromo.com</a>.
      </p>
    </div>
  );
}
