import Link from "next/link";
import { notFound } from "next/navigation";
import { SHOP_CATEGORIES } from "@/lib/data";

export function generateStaticParams() {
  return SHOP_CATEGORIES.filter((c) => !c.live).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/shop/[slug]">) {
  const { slug } = await params;
  const cat = SHOP_CATEGORIES.find((c) => c.slug === slug);
  if (!cat) return { title: "Category not found — BrandForge Promo" };
  return { title: `${cat.name} — coming soon | BrandForge Promo`, description: cat.description };
}

export default async function ShopCategoryPage({ params }: PageProps<"/shop/[slug]">) {
  const { slug } = await params;
  const cat = SHOP_CATEGORIES.find((c) => c.slug === slug);
  if (!cat || cat.live) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 py-14">
      <p className="text-sm font-bold uppercase tracking-wide text-forge">Shop · Coming soon</p>
      <h1 className="mt-2 text-3xl font-black text-navy sm:text-4xl">{cat.name}</h1>
      <p className="mt-3 text-lg text-slate-600">{cat.description}</p>
      <p className="mt-2 text-slate-600">
        Expected pricing: {cat.fromPrice} · {cat.minQty}. The full online
        configurator for {cat.name.toLowerCase()} is being built next, after lanyards.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/lanyards" className="rounded-lg bg-forge px-6 py-3 font-bold text-white hover:bg-orange-600">
          Shop Lanyards — live now →
        </Link>
        <Link href={`/get-a-quote?product=${encodeURIComponent(cat.name)}`} className="rounded-lg border border-navy px-6 py-3 font-bold text-navy hover:bg-slate-50">
          Get a quote for {cat.name}
        </Link>
      </div>
      <p className="mt-8 text-sm text-slate-500">
        In a hurry? Email <a className="font-bold text-forge underline" href="mailto:sales@brandforgepromo.com">sales@brandforgepromo.com</a> with
        your quantity and deadline and we will quote {cat.name.toLowerCase()} by email.
      </p>
    </div>
  );
}
