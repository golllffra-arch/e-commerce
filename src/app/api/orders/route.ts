import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { getCart } from "@/lib/cart";
import { prisma } from "@/lib/prisma";
import {
  CITY_NAMES,
  PAYMENT_METHODS,
  deliveryFeeForCity,
  FREE_DELIVERY_THRESHOLD,
} from "@/lib/constants";
import { generateOrderNumber } from "@/lib/utils";

const schema = z.object({
  customerName: z.string().trim().min(2, "Name is required").max(60),
  phone: z
    .string()
    .trim()
    .regex(/^9[78]\d{8}$/, "Enter a valid Nepali mobile number (e.g. 98XXXXXXXX)"),
  email: z.string().trim().email("Enter a valid email").max(120).optional().or(z.literal("")),
  city: z.enum(["Kathmandu", "Lalitpur", "Bhaktapur"], {
    message: "Delivery is only available in Kathmandu Valley: Kathmandu, Bhaktapur or Lalitpur",
  }),
  street: z.string().trim().min(5, "Enter your full address (street, ward, landmark)").max(200),
  notes: z.string().trim().max(500).optional().default(""),
  paymentMethod: z.enum(PAYMENT_METHODS),
});

export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const session = await getSession();
  const guestId = request.cookies.get("guest_id")?.value;

  const cart = await getCart(session?.sub ?? null, guestId ?? null);
  if (!cart || cart.items.length === 0) {
    return NextResponse.json(
      { error: "Your cart is empty. Add some festival tees first!" },
      { status: 400 }
    );
  }

  const subtotal = cart.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const deliveryFee =
    subtotal >= FREE_DELIVERY_THRESHOLD
      ? 0
      : deliveryFeeForCity(parsed.data.city) ?? 0;
  const total = subtotal + deliveryFee;

  const cityCheck = CITY_NAMES.includes(parsed.data.city as (typeof CITY_NAMES)[number]);
  if (!cityCheck) {
    return NextResponse.json(
      { error: "Delivery is only available in Kathmandu, Bhaktapur and Lalitpur" },
      { status: 400 }
    );
  }

  const outOfStock = cart.items.filter(
    (i) => i.productId && i.product && i.product.stock < i.quantity
  );
  if (outOfStock.length > 0) {
    return NextResponse.json(
      {
        error: "Some items went out of stock while ordering. Please update your cart.",
        items: outOfStock.map((i) => ({ id: i.id, title: i.title })),
      },
      { status: 409 }
    );
  }

  const orderNumber = generateOrderNumber();
  const history: { status: string; at: string }[] = [];

  const isOnline = parsed.data.paymentMethod !== "COD";
  const initialStatus = isOnline ? "PENDING_PAYMENT" : "RECEIVED";
  const initialPayment = isOnline ? "PENDING" : "COD";
  history.push({ status: initialStatus, at: new Date().toISOString() });

  const order = await prisma.$transaction(async (tx) => {
    for (const item of cart.items) {
      if (item.productId) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }
    }

    const created = await tx.order.create({
      data: {
        orderNumber,
        userId: session?.sub ?? null,
        customerName: parsed.data.customerName,
        phone: parsed.data.phone,
        email: parsed.data.email || null,
        city: parsed.data.city,
        street: parsed.data.street,
        notes: parsed.data.notes || null,
        paymentMethod: parsed.data.paymentMethod,
        paymentStatus: initialPayment,
        orderStatus: initialStatus,
        subtotal,
        deliveryFee,
        total,
        statusHistory: JSON.stringify(history),
        items: {
          create: cart.items.map((i) => ({
            productId: i.productId,
            itemType: i.itemType,
            title: i.title,
            size: i.size,
            color: i.color,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
            designImage: i.designImage,
            designNotes: i.designNotes,
            designMeta: i.designMeta,
          })),
        },
      },
      include: { items: true },
    });

    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    return created;
  });

  const response = NextResponse.json({
    order: {
      id: order.id,
      orderNumber: order.orderNumber,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      total: order.total,
      city: order.city,
    },
    needsPayment: isOnline,
  });

  response.cookies.set("dt_order", order.orderNumber, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60,
  });
  return response;
}

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const limit = Number(request.nextUrl.searchParams.get("limit") ?? 20);
  const orders = await prisma.order.findMany({
    where: { userId: session.sub },
    orderBy: { createdAt: "desc" },
    take: Math.min(limit, 50),
    include: { items: { select: { id: true, title: true, itemType: true, quantity: true, unitPrice: true, designImage: true } } },
  });
  return NextResponse.json({ orders });
}