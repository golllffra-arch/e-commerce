import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sp = new URL(request.url).searchParams;
  const from = sp.get("from") ? new Date(sp.get("from")!) : new Date(Date.now() - 30 * 86400000);
  const to = sp.get("to") ? new Date(sp.get("to")!) : new Date();

  const orders = await prisma.order.findMany({
    where: { createdAt: { gte: from, lt: to } },
    include: { items: true },
  });

  const active = orders.filter((o) => o.orderStatus !== "CANCELLED");
  const revenue = active.reduce((s, o) => s + o.total, 0);

  const byStatus = new Map<string, number>();
  for (const o of orders) byStatus.set(o.orderStatus, (byStatus.get(o.orderStatus) ?? 0) + 1);

  const byMethod = new Map<string, number>();
  for (const o of orders) byMethod.set(o.paymentMethod, (byMethod.get(o.paymentMethod) ?? 0) + 1);

  const productMap = new Map<string, { title: string; qty: number; revenue: number }>();
  const customCount = { qty: 0, revenue: 0 };
  for (const o of active) {
    for (const i of o.items) {
      if (i.itemType === "CUSTOM") {
        customCount.qty += i.quantity;
        customCount.revenue += i.quantity * i.unitPrice;
        continue;
      }
      const key = i.productId ?? i.title;
      const entry = productMap.get(key) ?? { title: i.title, qty: 0, revenue: 0 };
      entry.qty += i.quantity;
      entry.revenue += i.quantity * i.unitPrice;
      productMap.set(key, entry);
    }
  }

  const daily = new Map<string, { revenue: number; orders: number }>();
  for (const o of active) {
    const day = o.createdAt.toISOString().slice(0, 10);
    const entry = daily.get(day) ?? { revenue: 0, orders: 0 };
    entry.revenue += o.total;
    entry.orders += 1;
    daily.set(day, entry);
  }

  const lowStock = await prisma.product.findMany({
    where: { active: true, stock: { lte: 10 } },
    select: { id: true, title: true, stock: true, slug: true },
    orderBy: { stock: "asc" },
    take: 20,
  });

  return NextResponse.json({
    revenue,
    orderCount: orders.length,
    activeOrderCount: active.length,
    avgOrderValue: active.length ? Math.round(revenue / active.length) : 0,
    customCount,
    byStatus: Object.fromEntries(byStatus),
    byMethod: Object.fromEntries(byMethod),
    topProducts: [...productMap.entries()]
      .map(([, v]) => v)
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 10),
    daily: [...daily.entries()]
      .map(([date, v]) => ({ date, ...v }))
      .sort((a, b) => (a.date < b.date ? -1 : 1)),
    lowStock,
  });
}