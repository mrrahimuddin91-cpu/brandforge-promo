import { money } from "@/lib/data";
import { seedManagedProducts } from "@/lib/admin";
import { ProductDetail } from "@/components/StorefrontProducts";

// Admin-added products are only known at runtime (browser store), so this
// route is allowed to block on the runtime slug instead of prerendering.
export const instant = false;

// Generic product page for non-lanyard products added in the admin
// (wristbands, pins, stickers, ...). Lanyards keep /lanyards/[slug].
// No generateStaticParams: there are no seeded non-lanyard products, and
// admin-added ones are rendered on demand by the client ProductDetail.

export async function generateMetadata({ params }: PageProps<"/products/[slug]">) {
  // Static seed data ONLY — never MongoDB. With cacheComponents enabled,
  // a MongoDB driver call is uncached runtime data and fails prerendering
  // (this broke the v8.4 Netlify build, Dec 3, on /lanyards/[slug]).
  // seedManagedProducts() is a pure function over the constants in
  // lib/data.ts: no I/O, no env vars, no database. MongoDB-first product
  // data is served at request time by the client ProductDetail via
  // /api/products; the <head> metadata does not need it. A product that
  // exists only in MongoDB (or only in the admin) gets the generic
  // "Product not found" title here, but still renders its page.
  const { slug } = await params;
  const product = seedManagedProducts().find((p) => p.slug === slug);
  if (!product) return { title: "Product not found — BrandForge Promo" };
  return {
    title: product.metaTitle || `${product.name} — BrandForge Promo`,
    description:
      product.metaDescription ||
      `${product.description} From ${money(product.fromPrice)} each, minimum ${product.minQty}.`,
    keywords: product.metaKeywords,
  };
}

export default async function GenericProductPage({ params }: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  return <ProductDetail slug={slug} />;
}
