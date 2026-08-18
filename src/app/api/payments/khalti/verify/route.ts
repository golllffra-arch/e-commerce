import { NextRequest, NextResponse } from "next/server";
import { khaltiLookup } from "@/lib/payments/khalti";
import { prisma } from "@/lib/prisma";

/** Khalti redirects the browser here after payment. */
export async function GET(request: NextRequest) {
  const pidx = request.nextUrl.searchParams.get("pidx") ?? "";

  let order = null;
  let ok = false;
  let amountOk = false;

  if (pidx) {
    order = await prisma.order.findFirst({ where: { gatewayRef: pidx } });
    if (order) {
      const result = await khaltiLookup(pidx);
      ok = result.ok && result.status === "Completed";
      amountOk = result.ok && result.amount === order.total;

      if (ok && amountOk && order.paymentStatus !== "PAID") {
        let history: { status: string; at: string }[] = [];
        try {
          history = JSON.parse(order.statusHistory ?? "[]");
        } catch {
          history = [];
        }
        history.push({ status: "RECEIVED", at: new Date().toISOString() });
        await prisma.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: "PAID",
            orderStatus: "RECEIVED",
            statusHistory: JSON.stringify(history),
          },
        });
      }
    }
  }

  if (!order) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (ok && amountOk) {
    return NextResponse.redirect(
      new URL(`/orders/${order.orderNumber}?paid=1`, request.url)
    );
  }
  return NextResponse.redirect(
    new URL(
      `/orders/${order.orderNumber}?payment=failed${ok && !amountOk ? "&reason=amount-mismatch" : ""}`,
      request.url
    )
  );
}