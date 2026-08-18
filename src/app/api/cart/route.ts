import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getOrCreateCart, serializeCart } from "@/lib/cart";

export async function GET(request: NextRequest) {
  const session = await getSession();
  const guestId = request.cookies.get("guest_id")?.value;
  const cart = await getOrCreateCart(session?.sub ?? null, guestId ?? null);
  if (!cart) {
    return NextResponse.json({ items: [], subtotal: 0, count: 0 });
  }
  return NextResponse.json(serializeCart(cart));
}