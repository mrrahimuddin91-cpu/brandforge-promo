"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import ProductForm from "@/components/admin/ProductForm";
import { AdminPageHeader } from "@/components/admin/AdminUI";
import { loadManagedProducts, upsertManagedProduct } from "@/lib/admin";

export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [all] = useState(() => loadManagedProducts());
  const product = all.find((p) => p.id === params.id);

  if (!product) {
    return (
      <div>
        <AdminPageHeader
          title="Product not found"
          subtitle="This product may have been deleted, or you are in a different browser from the one where it was created (products live in this browser in v3)."
        />
        <Link href="/admin/products" className="mt-4 inline-block font-bold text-forge underline">
          ← Back to products
        </Link>
      </div>
    );
  }

  return (
    <div>
      <AdminPageHeader
        title={`Edit: ${product.name}`}
        subtitle={`SKU ${product.sku} · Slug ${product.slug} · ${product.category}`}
      />
      <div className="mt-6">
        <ProductForm
          initial={product}
          all={all}
          onSave={(p) => {
            upsertManagedProduct(p);
            window.dispatchEvent(new Event("brandforge-products-changed"));
            router.push("/admin/products");
          }}
          onCancel={() => router.push("/admin/products")}
        />
      </div>
    </div>
  );
}
