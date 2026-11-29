"use client";

// Create order (v7.4): /admin/orders/new — for phone, email and
// WhatsApp orders. Same form as the edit page, empty. On save the
// form creates the order in the checkout order store and navigates
// to its detail page.
import OrderForm from "@/components/admin/OrderForm";

export default function NewOrderPage() {
  return <OrderForm mode="create" />;
}
