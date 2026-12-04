import { connection, NextResponse } from "next/server";
import { getMongoOrder, patchMongoOrder } from "@/lib/mongo-store";
import type { Order } from "@/lib/admin";
import { adminSecretOk } from "@/lib/mongo-auth";

// One order by ref (v8.5).
// GET   /api/orders/BF-xxxxxx — public by ref: the buyer confirmation,
//       success and /pay pages need to find an order placed in another
//       browser. The ref is a random 6-digit number, and the response
//       carries only that one order — no list, no customer search.
// PATCH /api/orders/BF-xxxxxx — admin only (secret header/query):
//       status, payment status/note, delivery option, notes, totals.
//       Only the allow-listed fields in sanitiseOrderPatch are applied.
export async function GET(_req: Request, ctx: { params: Promise<{ ref: string }> }) {
  await connection();
  const { ref } = await ctx.params;
  const order = await getMongoOrder(ref);
  if (!order) {
    return NextResponse.json({ ok: false, error: "Order not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, order });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ ref: string }> }) {
  await connection();
  if (!adminSecretOk(req)) {
    return NextResponse.json({ ok: false, error: "Not authorised." }, { status: 401 });
  }
  const { ref } = await ctx.params;
  let patch: Partial<Order>;
  try {
    patch = (await req.json()) as Partial<Order>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }
  try {
    const order = await patchMongoOrder(ref, patch);
    if (!order) {
      return NextResponse.json({ ok: false, error: "Order not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, order });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not update the order.";
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
