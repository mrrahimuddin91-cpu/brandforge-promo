import { USE_CASES } from "@/lib/data";
import { UseCaseGrid } from "@/components/StorefrontProducts";

export function generateStaticParams() {
  return USE_CASES.map((u) => ({ slug: u.slug }));
}

export async function generateMetadata({ params }: PageProps<"/use/[slug]">) {
  const { slug } = await params;
  const useCase = USE_CASES.find((u) => u.slug === slug);
  if (!useCase) return { title: "Use-case not found — BrandForge Promo" };
  return {
    title: `${useCase.name} — BrandForge Promo`,
    description: `${useCase.note} Custom promotional products with a free proof, tier pricing and delivery by your event date.`,
  };
}

export default async function UseCasePage({ params }: PageProps<"/use/[slug]">) {
  const { slug } = await params;
  const useCase = USE_CASES.find((u) => u.slug === slug);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <p className="text-sm font-bold uppercase tracking-wide text-forge">Shop by use</p>
      <h1 className="mt-2 text-3xl font-black text-navy sm:text-4xl">
        {useCase ? useCase.name : "Use-case not found"}
      </h1>
      <p className="mt-3 max-w-3xl text-lg text-slate-600">
        Products for this occasion — every one with live tier pricing, a free
        digital proof before production, and delivery by your event date.
      </p>
      <div className="mt-6">
        <UseCaseGrid slug={slug} />
      </div>
    </div>
  );
}
