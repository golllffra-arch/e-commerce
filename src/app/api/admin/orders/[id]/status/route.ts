import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ORDER_STATUSES } from "@/lib/constants";

const schema = z.object({
  status: z.enum(ORDER_STATUSES),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status" }, { status: 422 });
  }
  const { status } = parsed.data;

  if (status === order.orderStatus) {
    return NextResponse.json({ order, unchanged: true });
  }

  let history: { status: string; at: string }[] = [];
  try {
    history = JSON.parse(order.statusHistory ?? "[]");
  } catch {
    history = [];
  }
  history.push({ status, at: new Date().toISOString() });

  const updated = await prisma.$transaction(async (tx) => {
    if (status === "CANCELLED" && order.orderStatus !== "CANCELLED") {
      for (const item of order.items) {
        if (item.productId) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
    }

    return tx.order.update({
      where: { id: order.id },
      data: {
        orderStatus: status,
        statusHistory: JSON.stringify(history),
        ...(status === "CANCELLED" && order.paymentStatus === "PAID"
          ? { paymentStatus: "REFUNDED" }
          : {}),
        ...(order.paymentStatus === "PENDING" && status !== "PENDING_PAYMENT"
          ? { paymentStatus: "PAID" }
          : {}),
      },
      include: { items: true },
    });
  });

  return NextResponse.json({ order: updated });
}