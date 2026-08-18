import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseJson } from "@/lib/utils";

const HISTORY_LABELS: Record<string, string> = {
  PENDING_PAYMENT: "Payment started",
  RECEIVED: "Order received",
  PRINTING: "Printing in progress",
  SHIPPED: "Shipped to your city",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

function deliveryEstimate(order: {
  orderStatus: string;
  createdAt: Date;
}): { date: Date; label: string } | null {
  if (order.orderStatus === "DELIVERED") return null;
  const base = new Date(order.createdAt);
  base.setDate(base.getDate() + (order.orderStatus === "RECEIVED" ? 3 : 2));
  return { date: base, label: "Estimated delivery" };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getSession();
  const phone = request.nextUrl.searchParams.get("phone");

  const order = await prisma.order.findFirst({
    where: { OR: [{ id }, { orderNumber: id }] },
    include: { items: true },
  });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  const isOwner = session && order.userId === session.sub;
  const isAdmin = session?.role === "ADMIN";
  const phoneMatch = phone && order.phone === phone;

  if (!isOwner && !isAdmin && !phoneMatch) {
    return NextResponse.json(
      { error: "Enter the phone number used on this order to view it" },
      { status: 403 }
    );
  }

  const estimate = deliveryEstimate(order);
  return NextResponse.json({
    order: {
      id: order.id,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      phone: order.phone,
      email: isOwner || isAdmin ? order.email : null,
      city: order.city,
      street: order.street,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      orderStatus: order.orderStatus,
      subtotal: order.subtotal,
      deliveryFee: order.deliveryFee,
      total: order.total,
      notes: order.notes,
      gatewayRef: order.gatewayRef,
      createdAt: order.createdAt,
      statusHistory: parseJson<{ status: string; at: string }[]>(order.statusHistory) ?? [],
      historyLabels: HISTORY_LABELS,
      estimatedDelivery: estimate,
      items: order.items.map((i) => ({
        id: i.id,
        itemType: i.itemType,
        title: i.title,
        size: i.size,
        color: i.color,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        designImage: i.designImage,
        designNotes: i.designNotes,
        designMeta: parseJson<object>(i.designMeta),
      })),
    },
  });
}