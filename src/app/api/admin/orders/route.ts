import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ORDER_STATUSES } from "@/lib/constants";

const PAGE_SIZE = 30;

export async function GET(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sp = new URL(request.url).searchParams;
  const status = sp.get("status") ?? "";
  const method = sp.get("method") ?? "";
  const q = (sp.get("q") ?? "").trim().toLowerCase();
  const customOnly = sp.get("custom") === "1";
  const page = Math.max(parseInt(sp.get("page") ?? "1", 10) || 1, 1);

  const where: Record<string, unknown> = {};
  if (status && ORDER_STATUSES.includes(status as (typeof ORDER_STATUSES)[number])) {
    where.orderStatus = status;
  }
  if (method) where.paymentMethod = method;
  if (customOnly) where.items = { some: { itemType: "CUSTOM" } };
  if (q) {
    where.OR = [
      { orderNumber: { contains: q } },
      { customerName: { contains: q } },
      { phone: { contains: q } },
    ];
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: { items: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.order.count({ where }),
  ]);

  const list = orders.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    customerName: o.customerName,
    phone: o.phone,
    city: o.city,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    orderStatus: o.orderStatus,
    total: o.total,
    itemCount: o.items.reduce((s, i) => s + i.quantity, 0),
    hasCustom: o.items.some((i) => i.itemType === "CUSTOM"),
    createdAt: o.createdAt,
  }));

  return NextResponse.json({
    orders: list,
    total,
    page,
    pageSize: PAGE_SIZE,
    hasMore: page * PAGE_SIZE < total,
  });
}