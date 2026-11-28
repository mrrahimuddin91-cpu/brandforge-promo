import type { ReactNode } from "react";
import AdminShell from "@/components/admin/AdminShell";

export const metadata = {
  title: "Admin — BrandForge Promo",
  description: "BrandForge Promo store admin: orders, products, proofs and customers.",
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
