import { NextRequest, NextResponse } from "next/server";
import { khaltiInitiate } from "@/lib/payments/khalti";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const session = await getSession();
  const { orderNumber } = await request.json().catch(() => ({}));

  if (typeof orderNumber !== "string" || !orderNumber) {
    return NextResponse.json({ error: "Order number missing" }, { status: 422 });
  }

  const order = await prisma.order.findUnique({ where: { orderNumber } });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  if (order.paymentMethod !== "KHALTI") {
    return NextResponse.json({ error: "Order is not set for Khalti payment" }, { status: 400 });
  }
  if (order.paymentStatus !== "PENDING") {
    return NextResponse.json({ error: "This order is already paid or closed" }, { status: 400 });
  }

  const owner = session && order.userId === session.sub;
  const admin = session?.role === "ADMIN";
  const browserOk = request.cookies.get("dt_order")?.value === order.orderNumber;
  if (!owner && !admin && !browserOk) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const result = await khaltiInitiate({
    amount: order.total,
    purchaseOrderId: order.orderNumber,
    purchaseOrderName: `Dashain Tees Order ${order.orderNumber}`,
    returnUrl: `${process.env.APP_URL}/api/payments/khalti/verify`,
    websiteUrl: process.env.APP_URL || "http://localhost:3000",
    customer: {
      name: order.customerName,
      email: order.email ?? undefined,
      phone: order.phone,
    },
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 502 });
  }

  await prisma.order.update({
    where: { id: order.id },
    data: { gatewayRef: result.pidx },
  });

  return NextResponse.json({ paymentUrl: result.paymentUrl });
}