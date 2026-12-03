import { money } from "@/lib/data";
import { getCatalogueProducts } from "@/lib/mongo-products";
import { ProductDetail } from "@/components/StorefrontProducts";

// Admin-added products are only known at runtime (browser store), so this
// route is allowed to block on the runtime slug instead of prerendering.
export const instant = false;

// Generic product page for non-lanyard products added in the admin
// (wristbands, pins, stickers, ...). Lanyards keep /lanyards/[slug].
// No generateStaticParams: there are no seeded non-lanyard products, and
// admin-added ones are rendered on demand by the client ProductDetail.

export async function generateMetadata({ params }: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  const product = (await getCatalogueProducts()).find((p) => p.slug === slug);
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
