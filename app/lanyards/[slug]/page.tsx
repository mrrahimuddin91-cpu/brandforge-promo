import { LANYARDS, getLanyard, money } from "@/lib/data";
import { seedManagedProducts } from "@/lib/admin";
import { ProductDetail } from "@/components/StorefrontProducts";

export function generateStaticParams() {
  return LANYARDS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/lanyards/[slug]">) {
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
