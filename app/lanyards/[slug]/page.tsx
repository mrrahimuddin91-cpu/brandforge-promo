import { LANYARDS, getLanyard, money } from "@/lib/data";
import { seedManagedProducts } from "@/lib/admin";
import { ProductDetail } from "@/components/StorefrontProducts";

export function generateStaticParams() {
  // Static seed slugs ONLY — never MongoDB here. With cacheComponents
  // enabled, a MongoDB driver call is uncached runtime data and fails
  // prerendering (this broke the v8.4 Netlify build, Dec 3: "encountered
  // uncached or runtime data in generateMetadata()" on
  // /lanyards/dye-sublimation). The runtime page is a client component
  // that fetches /api/products, so a Mongo-only lanyard still renders on
  // demand — dynamicParams defaults to true, so slugs outside this list
  // are rendered at request time instead of prerendered.
  return LANYARDS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/lanyards/[slug]">) {
  // Static seed data ONLY — same reason as generateStaticParams above.
  // seedManagedProducts() is a pure function over the constants in
  // lib/data.ts: no I/O, no env vars, no database. MongoDB-first product
  // data is served at request time by the client ProductDetail via
  // /api/products; the <head> metadata does not need it.
  const { slug } = await params;
  const managed = seedManagedProducts().find((p) => p.slug === slug);
  if (managed) {
    return {
      title: managed.metaTitle || `${managed.name} — BrandForge Promo`,
      description:
        managed.metaDescription ||
        `${managed.description} From ${money(managed.fromPrice)} each, minimum ${managed.minQty}.`,
      keywords: managed.metaKeywords,
      openGraph: {
        title: managed.ogTitle || managed.metaTitle,
        description: managed.ogDescription || managed.metaDescription,
      },
    };
  }
  const product = getLanyard(slug);
  if (!product) return { title: "Product not found — BrandForge Promo" };
  return {
    title: `${product.name} — BrandForge Promo`,
    description: `${product.description} From ${money(product.fromPrice)} each, minimum ${product.minQty}.`,
  };
}

export default async function ProductPage({ params }: PageProps<"/lanyards/[slug]">) {
  const { slug } = await params;
  // Client component reads the admin product store (v3), so admin-added
  // lanyards render here too — not only the 8 seeded in generateStaticParams.
  return <ProductDetail slug={slug} />;
}
