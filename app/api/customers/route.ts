import { connection, NextResponse } from "next/server";
import { getMongoCustomers } from "@/lib/mongo-store";
import { adminSecretOk } from "@/lib/mongo-auth";

// Customers (v8.5) — admin only. The customers collection is maintained
// from orders (one doc per email, orderCount / totalSpent / lastOrder).
// Without MongoDB the admin keeps deriving customers from its browser
// orders, exactly as before.
export async function GET(req: Request) {
  await connection();
  if (!adminSecretOk(req)) {
    return NextResponse.json({ ok: false, error: "Not authorised." }, { status: 401 });
  }
  const customers = await getMongoCustomers();
  if (customers === null) {
    return NextResponse.json({ source: "local", customers: [] });
  }
  return NextResponse.json({ source: "mongodb", customers });
}
