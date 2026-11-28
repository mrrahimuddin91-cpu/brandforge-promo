import { notFound } from "next/navigation";
import { SHOP_CATEGORIES } from "@/lib/data";
import { ShopCategoryGrid } from "@/components/StorefrontProducts";

export function generateStaticParams() {
  return SHOP_CATEGORIES.filter((c) => !c.live).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/shop/[slug]">) {
  const { slug } = await params;
  const cat = SHOP_CATEGORIES.find((c) => c.slug === slug);
  if (!cat) return { title: "Category not found — BrandForge Promo" };
  return { title: `${cat.name} | BrandForge Promo`, description: cat.description };
}

export default async function ShopCategoryPage({ params }: PageProps<"/shop/[slug]">) {
  const { slug } = await params;
  const cat = SHOP_CATEGORIES.find((c) => c.slug === slug);
  if (!cat || cat.live) notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 py-14">
      <p className="text-sm font-bold uppercase tracking-wide text-forge">Shop · {cat.name}</p>
      <h1 className="mt-2 text-3xl font-black text-navy sm:text-4xl">{cat.name}</h1>
      {/* Client grid: lists Active admin products in this category when any
          exist, otherwise shows the coming-soon content. */}
      <ShopCategoryGrid slug={slug} />
    </div>
  );
}
