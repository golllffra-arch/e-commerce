import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { getOrCreateCart, serializeCart } from "@/lib/cart";
import { prisma } from "@/lib/prisma";

const qtySchema = z.object({
  quantity: z.number().int().min(1).max(50),
});

async function findOwnedItem(request: NextRequest, id: string) {
  const session = await getSession();
  const guestId = request.cookies.get("guest_id")?.value;
  const cart = await getOrCreateCart(session?.sub ?? null, guestId ?? null);
  if (!cart) return { cart: null, item: null };
  const item = await prisma.cartItem.findFirst({ where: { id, cartId: cart.id } });
  return { cart, item };
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { cart, item } = await findOwnedItem(request, id);
  if (!cart || !item) {
    return NextResponse.json({ error: "Item not found in cart" }, { status: 404 });
  }

  const parsed = qtySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid quantity" }, { status: 422 });
  }
  const { quantity } = parsed.data;

  if (item.productId) {
    const product = await prisma.product.findUnique({ where: { id: item.productId } });
    if (product && quantity > product.stock) {
      return NextResponse.json(
        { error: `Only ${product.stock} left in stock. Festival stock is limited!` },
        { status: 409 }
      );
    }
  }

  await prisma.cartItem.update({ where: { id: item.id }, data: { quantity } });

  const session = await getSession();
  const guestId = request.cookies.get("guest_id")?.value;
  const updated = await getOrCreateCart(session?.sub ?? null, guestId ?? null);
  return NextResponse.json({ cart: serializeCart(updated!) });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { cart, item } = await findOwnedItem(request, id);
  if (!cart || !item) {
    return NextResponse.json({ error: "Item not found in cart" }, { status: 404 });
  }

  await prisma.cartItem.delete({ where: { id: item.id } });

  const session = await getSession();
  const guestId = request.cookies.get("guest_id")?.value;
  const updated = await getOrCreateCart(session?.sub ?? null, guestId ?? null);
  return NextResponse.json({ cart: serializeCart(updated!) });
}