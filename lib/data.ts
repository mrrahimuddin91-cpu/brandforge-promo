// BrandForge Promo — product data (local data layer, v1).
// Structured so a Medusa v2 backend can replace this file later:
// products have a stable sku/slug, tier pricing, options and specs.
// Tier prices are BrandForge launch pricing, anchored to the
// "from" price for each style. They are not copied from any competitor.

export type PriceTier = { qty: number; price: number };

export type LanyardProduct = {
  slug: string;
  sku: string;
  name: string;
  shortName: string;
  fromPrice: number;
  minQty: number;
  material: string;
  printMethod: string;
  description: string;
  bestFor: string[];
  colour: string; // hex for the SVG placeholder art
  tiers: PriceTier[];
};

export const LANYARDS: LanyardProduct[] = [
  {
    slug: "dye-sublimation",
    sku: "L01",
    name: "Dye Sublimation Lanyards",
    shortName: "Dye Sublimation",
    fromPrice: 0.26,
    minQty: 1,
    material: "Ultra-soft premium polyester",
    printMethod: "Full-colour dye sublimation, front and back",
    description:
      "Our most versatile lanyard. Your artwork is dyed into the fabric, so you get unlimited colours, gradients and photos edge to edge, with a smooth finish that will not crack or peel.",
    bestFor: ["Conferences", "Trade shows", "Schools"],
    colour: "#2563eb",
    tiers: [
      { qty: 1, price: 1.85 },
      { qty: 25, price: 0.95 },
      { qty: 50, price: 0.72 },
      { qty: 100, price: 0.55 },
      { qty: 250, price: 0.42 },
      { qty: 500, price: 0.32 },
      { qty: 1000, price: 0.26 },
    ],
  },
  {
    slug: "one-color-sublimation",
    sku: "L017",
    name: "One Color Sublimation Lanyards",
    shortName: "One Color Sublimation",
    fromPrice: 0.4,
    minQty: 1,
    material: "Soft polyester sublimation fabric",
    printMethod: "One-colour dye sublimation",
    description:
      "The clean, low-cost way to get a full sublimation look. One bold imprint colour dyed into soft polyester — sharp, durable and ideal when your logo only needs one colour to stand out.",
    bestFor: ["Giveaways", "Staff IDs", "Volunteers"],
    colour: "#dc2626",
    tiers: [
      { qty: 1, price: 2.1 },
      { qty: 25, price: 1.15 },
      { qty: 50, price: 0.88 },
      { qty: 100, price: 0.68 },
      { qty: 250, price: 0.55 },
      { qty: 500, price: 0.46 },
      { qty: 1000, price: 0.4 },
    ],
  },
  {
    slug: "polyester",
    sku: "L02",
    name: "Polyester Lanyards",
    shortName: "Polyester",
    fromPrice: 0.45,
    minQty: 1,
    material: "High-quality woven polyester",
    printMethod: "Screen printing",
    description:
      "The everyday workhorse. Durable woven polyester with crisp screen-printed text and logos that stay readable through daily wear — the standard choice for offices, schools and events.",
    bestFor: ["Offices", "Schools", "Daily ID badges"],
    colour: "#059669",
    tiers: [
      { qty: 1, price: 2.25 },
      { qty: 25, price: 1.25 },
      { qty: 50, price: 0.95 },
      { qty: 100, price: 0.75 },
      { qty: 250, price: 0.6 },
      { qty: 500, price: 0.5 },
      { qty: 1000, price: 0.45 },
    ],
  },
  {
    slug: "nylon",
    sku: "L03",
    name: "Nylon Lanyards",
    shortName: "Nylon",
    fromPrice: 0.46,
    minQty: 1,
    material: "Smooth woven nylon",
    printMethod: "Screen printing",
    description:
      "A smoother, slightly glossier finish than polyester, for a more polished look. A popular pick for corporate events and customer-facing teams where presentation matters.",
    bestFor: ["Corporate events", "Hospitality", "VIP passes"],
    colour: "#7c3aed",
    tiers: [
      { qty: 1, price: 2.35 },
      { qty: 25, price: 1.3 },
      { qty: 50, price: 0.98 },
      { qty: 100, price: 0.78 },
      { qty: 250, price: 0.62 },
      { qty: 500, price: 0.52 },
      { qty: 1000, price: 0.46 },
    ],
  },
  {
    slug: "woven",
    sku: "L04",
    name: "Woven Lanyards",
    shortName: "Woven",
    fromPrice: 0.34,
    minQty: 20,
    material: "Heavy-duty woven fabric, polyester thread",
    printMethod: "Design woven in with thread",
    description:
      "Your logo is stitched into the fabric thread by thread, so it cannot fade, rub off or peel. The premium, long-lasting choice for teams that will wear the same lanyard for years.",
    bestFor: ["Executive staff", "Memberships", "Long-term use"],
    colour: "#b45309",
    tiers: [
      { qty: 20, price: 1.45 },
      { qty: 50, price: 0.95 },
      { qty: 100, price: 0.7 },
      { qty: 250, price: 0.52 },
      { qty: 500, price: 0.4 },
      { qty: 1000, price: 0.34 },
    ],
  },
  {
    slug: "tubular",
    sku: "L07",
    name: "Tubular Lanyards",
    shortName: "Tubular",
    fromPrice: 0.4,
    minQty: 20,
    material: "Tubular woven polyester, 2 mm thick",
    printMethod: "Screen printing",
    description:
      "A thicker, rounder cord that feels comfortable all day and reads well from a distance. A budget-friendly favourite for trade shows, festivals and large giveaways.",
    bestFor: ["Trade shows", "Festivals", "Large giveaways"],
    colour: "#0891b2",
    tiers: [
      { qty: 20, price: 1.55 },
      { qty: 50, price: 1.05 },
      { qty: 100, price: 0.78 },
      { qty: 250, price: 0.58 },
      { qty: 500, price: 0.46 },
      { qty: 1000, price: 0.4 },
    ],
  },
  {
    slug: "reflective",
    sku: "L015",
    name: "Reflective Lanyards",
    shortName: "Reflective",
    fromPrice: 0.7,
    minQty: 100,
    material: "Polyester with reflective strip",
    printMethod: "Screen printing on reflective base",
    description:
      "High-visibility lanyards for outdoor, evening and industrial settings. The reflective strip catches light so staff and volunteers stay easy to spot after dark.",
    bestFor: ["Outdoor events", "Warehouses", "Night shifts"],
    colour: "#ca8a04",
    tiers: [
      { qty: 100, price: 1.6 },
      { qty: 250, price: 1.15 },
      { qty: 500, price: 0.88 },
      { qty: 1000, price: 0.7 },
    ],
  },
  {
    slug: "two-tone",
    sku: "L016",
    name: "Two-Tone Lanyards",
    shortName: "Two-Tone",
    fromPrice: 0.74,
    minQty: 50,
    material: "Woven polyester, two colours",
    printMethod: "Screen printing",
    description:
      "Two colours running the full length of the lanyard for a bolder look that stands out in a crowd. A good fit for brands with a strong colour pair.",
    bestFor: ["Sports teams", "Schools", "Brand launches"],
    colour: "#db2777",
    tiers: [
      { qty: 50, price: 1.7 },
      { qty: 100, price: 1.25 },
      { qty: 250, price: 0.98 },
      { qty: 500, price: 0.82 },
      { qty: 1000, price: 0.74 },
    ],
  },
];

export function getLanyard(slug: string) {
  return LANYARDS.find((p) => p.slug === slug);
}

/** Unit price for a quantity: the highest tier whose qty is <= quantity. */
export function unitPriceFor(product: LanyardProduct, qty: number): number {
  let price = product.tiers[product.tiers.length - 1].price;
  for (const tier of product.tiers) {
    if (qty >= tier.qty) price = tier.price;
  }
  return price;
}

export const LENGTHS = ["30 in", "36 in", "42 in", "48 in"];
export const WIDTHS: { label: string; add: number }[] = [
  { label: '5/8"', add: 0 },
  { label: '3/4"', add: 0.05 },
  { label: '1"', add: 0.1 },
];

export const ATTACHMENTS: { label: string; add: number }[] = [
  { label: "Bulldog Clip", add: 0 },
  { label: "J-Hook", add: 0 },
  { label: "Key Ring", add: 0 },
  { label: "Oval Hook", add: 0 },
  { label: "Carabiner", add: 0.12 },
  { label: "Breakaway", add: 0.1 },
  { label: "Side Release Buckle", add: 0.08 },
  { label: "Badge Holder", add: 0.25 },
];

export const BAND_COLOURS = [
  { name: "Navy", hex: "#1e3a5f" },
  { name: "Black", hex: "#111827" },
  { name: "White", hex: "#f8fafc" },
  { name: "Red", hex: "#dc2626" },
  { name: "Royal Blue", hex: "#2563eb" },
  { name: "Green", hex: "#059669" },
  { name: "Orange", hex: "#ea580c" },
  { name: "Purple", hex: "#7c3aed" },
  { name: "Pink", hex: "#db2777" },
  { name: "Yellow", hex: "#eab308" },
];

export const IMPRINT_COLOURS = [
  "White",
  "Black",
  "Red",
  "Navy",
  "Gold",
  "Silver",
  "Full Colour",
];

export type ShopCategory = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  fromPrice: string;
  minQty: string;
  live: boolean;
};

export const SHOP_CATEGORIES: ShopCategory[] = [
  {
    slug: "lanyards",
    name: "Lanyards",
    tagline: "Badges, events & everyday ID",
    description:
      "Sublimation, polyester, nylon, woven and more — custom printed with your logo, from a single piece to 10,000+.",
    fromPrice: "from $0.26",
    minQty: "Min. 1",
    live: true,
  },
  {
    slug: "wristbands",
    name: "Wristbands",
    tagline: "Silicone, Tyvek & vinyl",
    description:
      "Debossed, printed and colour-filled silicone bands for fundraisers and awareness, plus Tyvek and vinyl for event entry.",
    fromPrice: "from $0.08",
    minQty: "Min. 1",
    live: false,
  },
  {
    slug: "pins",
    name: "Lapel Pins",
    tagline: "Soft & hard enamel",
    description:
      "Soft enamel, hard enamel, die-struck and 3D pins for employee recognition, membership and collectibles.",
    fromPrice: "from $0.49",
    minQty: "Min. 50",
    live: false,
  },
  {
    slug: "stickers",
    name: "Stickers",
    tagline: "Die-cut, vinyl & holographic",
    description:
      "Waterproof vinyl stickers in any shape — die-cut, kiss-cut, clear and holographic, on sheets or rolls.",
    fromPrice: "from $0.07",
    minQty: "Min. 10",
    live: false,
  },
  {
    slug: "apparel",
    name: "Apparel",
    tagline: "Tees, hoodies & polos",
    description:
      "Custom tees, hoodies, polos, jackets and caps with screen print or embroidery for teams and events.",
    fromPrice: "from $6.50",
    minQty: "Min. 12",
    live: false,
  },
  {
    slug: "drinkware",
    name: "Drinkware",
    tagline: "Tumblers, mugs & bottles",
    description:
      "Insulated tumblers, ceramic mugs and water bottles with laser engraving or full-colour print.",
    fromPrice: "from $3.95",
    minQty: "Min. 24",
    live: false,
  },
  {
    slug: "can-coolers",
    name: "Can Coolers",
    tagline: "Foam & neoprene koozies",
    description:
      "Collapsible foam and neoprene can coolers for weddings, tailgates, trade shows and brewery events.",
    fromPrice: "from $0.35",
    minQty: "Min. 1",
    live: false,
  },
  {
    slug: "corporate-gifts",
    name: "Corporate Gifts",
    tagline: "Gift sets & onboarding kits",
    description:
      "Curated gift sets — drinkware, notebooks, tech and apparel — for onboarding, holidays and client thank-yous.",
    fromPrice: "from $12.00",
    minQty: "Min. 25",
    live: false,
  },
];

export const SHOP_BY_USE = [
  { name: "Conferences", note: "Badges, lanyards & swag for every attendee" },
  { name: "Schools", note: "Student IDs, clubs, teams & fundraisers" },
  { name: "Sports Teams", note: "Team colours, fan gear & event merch" },
  { name: "Nonprofits", note: "Awareness bands, pins & fundraiser items" },
  { name: "Trade Shows", note: "Booth giveaways people actually keep" },
  { name: "Employee Gifts", note: "Onboarding kits & recognition gifts" },
];

export const money = (n: number) => `$${n.toFixed(2)}`;

// ---- v4: transparent pricing + in-hands delivery (research §2, §4, §6) ----
// No setup fee is charged on BrandForge launch pricing: artwork and setup
// are included ($0), so the all-in total is products + shipping (+ tax,
// calculated at checkout). Shipping is free over $99, otherwise $9.99 flat.

export const FREE_SHIPPING_THRESHOLD = 99;
export const FLAT_SHIPPING = 9.99;

/** Flat shipping for an order subtotal (free over the threshold). */
export function shippingFor(subtotal: number): number {
  return subtotal >= FREE_SHIPPING_THRESHOLD || subtotal <= 0 ? 0 : FLAT_SHIPPING;
}

/** Add (or subtract, with negative days) business days, skipping Sat/Sun. */
export function addBusinessDays(from: Date, days: number): Date {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const step = days >= 0 ? 1 : -1;
  let remaining = Math.abs(days);
  while (remaining > 0) {
    d.setDate(d.getDate() + step);
    const day = d.getDay();
    if (day !== 0 && day !== 6) remaining -= 1;
  }
  return d;
}

export function formatShortDate(d: Date): string {
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function toDateInputValue(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * In-hands estimate for an order placed today. Production is 1–4 business
 * days AFTER proof approval (proof takes 2–4 business hours), plus shipping
 * time — so the earliest realistic in-hands date is ~4 business days out
 * and the typical one ~7. Labelled as an estimate everywhere it is shown.
 */
export function inHandsEstimate(from: Date = new Date()): {
  earliest: Date;
  typical: Date;
} {
  return {
    earliest: addBusinessDays(from, 4),
    typical: addBusinessDays(from, 7),
  };
}

/**
 * Latest order-by date for a given in-hands/event date on standard
 * production: 7 business days before the event (1 proof + up to 4
 * production + shipping buffer). Estimate — rush is via quote.
 */
export function orderByDate(eventDate: Date): Date {
  return addBusinessDays(eventDate, -7);
}

// ---- v4: shop by use-case (research §3, §8) ----

export type UseCase = {
  slug: string;
  name: string;
  note: string;
  /** bestFor tags on products that match this use-case. */
  tags: string[];
};

export const USE_CASES: UseCase[] = [
  {
    slug: "trade-shows-events",
    name: "Trade Shows & Events",
    note: "Badges, lanyards & booth giveaways for every attendee",
    tags: ["Trade shows", "Conferences", "Festivals", "Large giveaways"],
  },
  {
    slug: "employee-gifts-onboarding",
    name: "Employee Gifts & Onboarding",
    note: "Onboarding kits, recognition & holiday gifts for your team",
    tags: ["Offices", "Corporate events", "Executive staff", "Daily ID badges"],
  },
  {
    slug: "schools-teams",
    name: "Schools & Teams",
    note: "Student IDs, clubs, teams, spirit wear & fundraisers",
    tags: ["Schools", "Sports teams", "Memberships"],
  },
  {
    slug: "nonprofits-fundraisers",
    name: "Nonprofits & Fundraisers",
    note: "Awareness bands, pins & fundraiser items for your cause",
    tags: ["Volunteers", "Giveaways", "Memberships"],
  },
  {
    slug: "holiday-corporate-gifts",
    name: "Holiday & Corporate Gifts",
    note: "Year-end gifts & client thank-yous, ordered in time",
    tags: ["Corporate events", "Executive staff", "Brand launches", "VIP passes"],
  },
];
