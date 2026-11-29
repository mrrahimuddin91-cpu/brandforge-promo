"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ProductForm from "@/components/admin/ProductForm";
import { AdminPageHeader } from "@/components/admin/AdminUI";
import {
  blankManagedProduct,
  loadManagedProducts,
  upsertManagedProduct,
} from "@/lib/admin";

export default function NewProductPage() {
  const router = useRouter();
  const [all] = useState(() => loadManagedProducts());

  return (
    <div>
      <AdminPageHeader
        title="Add New Product"
        subtitle="Fill in every field you need — pricing tiers, specs, SEO and image. Save to publish it to the storefront in this browser."
      />
      <div className="mt-6">
        <ProductForm
          initial={blankManagedProduct()}
          all={all}
          onSave={(p) => {
            upsertManagedProduct({ ...p, status: p.status === "Draft" && p.name ? p.status : p.status });
            window.dispatchEvent(new Event("brandforge-products-changed"));
            router.push("/admin/products");
          }}
          onCancel={() => router.push("/admin/products")}
        />
      </div>
    </div>
  );
}
