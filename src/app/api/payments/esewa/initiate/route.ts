import { NextRequest, NextResponse } from "next/server";
import { esewaFormFields } from "@/lib/payments/esewa";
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

  if (order.paymentMethod !== "ESEWA") {
    return NextResponse.json({ error: "Order is not set for eSewa payment" }, { status: 400 });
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

  const { actionUrl, fields } = esewaFormFields({
    orderNumber: order.orderNumber,
    amount: order.total,
    returnUrl: `${process.env.APP_URL}/api/payments/esewa/verify`,
    failureUrl: `${process.env.APP_URL}/orders/${order.orderNumber}?payment=failed`,
  });

  return NextResponse.json({ actionUrl, fields });
}