import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getCart, getOrCreateCart, serializeCart } from "@/lib/cart";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const order = await prisma.order.findFirst({
    where: { OR: [{ id }, { orderNumber: id }], userId: session.sub },
    include: { items: true },
  });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (order.orderStatus === "CANCELLED") {
    return NextResponse.json({ error: "This order was cancelled" }, { status: 400 });
  }

  const cart = await getOrCreateCart(session.sub, null);
  if (!cart) return NextResponse.json({ error: "Cart unavailable" }, { status: 500 });

  const current = await getCart(session.sub, null);
  const existingItems = current?.items ?? [];

  for (const item of order.items) {
    const match = existingItems.find(
      (e) =>
        e.itemType === item.itemType &&
        e.productId === item.productId &&
        e.size === item.size &&
        e.color === item.color &&
        e.designImage === item.designImage
    );
    if (match) {
      await prisma.cartItem.update({
        where: { id: match.id },
        data: { quantity: match.quantity + item.quantity },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId: item.productId,
          itemType: item.itemType,
          title: item.title,
          size: item.size,
          color: item.color,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          designImage: item.designImage,
          designNotes: item.designNotes,
          designMeta: item.designMeta,
        },
      });
    }
  }

  const updated = await getCart(session.sub, null);
  return NextResponse.json({ cart: serializeCart(updated!) });
}