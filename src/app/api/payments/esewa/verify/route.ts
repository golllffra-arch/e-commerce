import { NextRequest, NextResponse } from "next/server";
import { esewaVerify } from "@/lib/payments/esewa";
import { prisma } from "@/lib/prisma";

/** eSewa redirects the browser here after payment. */
export async function GET(request: NextRequest) {
  const pid = request.nextUrl.searchParams.get("pid") ?? "";
  const refId = request.nextUrl.searchParams.get("refId") ?? "";
  const amt = Number(request.nextUrl.searchParams.get("amt") ?? 0);

  let ok = false;
  let reason = "";
  const order = await prisma.order.findUnique({ where: { orderNumber: pid } });

  if (order && amt > 0 && refId) {
    const result = await esewaVerify({ amount: amt, orderNumber: pid, refId });
    ok = result.ok;
    reason = result.message ?? "";

    if (result.ok && order.paymentStatus !== "PAID") {
      const history = safeHistory(order.statusHistory);
      history.push({ status: "RECEIVED", at: new Date().toISOString() });
      await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: "PAID",
          orderStatus: "RECEIVED",
          gatewayRef: refId,
          statusHistory: JSON.stringify(history),
        },
      });
    }
  }

  if (ok) {
    return NextResponse.redirect(
      new URL(`/orders/${pid}?paid=1`, request.url)
    );
  }
  const url = new URL(`/orders/${pid}?payment=failed`, request.url);
  if (reason) url.searchParams.set("reason", reason);
  return NextResponse.redirect(url);
}

function safeHistory(raw: string | null): { status: string; at: string }[] {
  try {
    const parsed = JSON.parse(raw ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}