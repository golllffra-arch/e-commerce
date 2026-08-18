import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { setGuestCookie } from "@/lib/cookies";
import { getOrCreateCart, serializeCart } from "@/lib/cart";
import { prisma } from "@/lib/prisma";
import { jsonArray } from "@/lib/json";
import { CUSTOM_TEE_PRICE, CUSTOM_TEE_PREMIUM_PRICE, SIZES } from "@/lib/constants";

const stockSchema = z.object({
  itemType: z.literal("STOCK"),
  productId: z.string().min(1),
  size: z.enum(SIZES),
  color: z.string().min(1).max(40),
  quantity: z.number().int().min(1).max(50),
});

const customSchema = z.object({
  itemType: z.literal("CUSTOM"),
  title: z.string().trim().min(1).max(120),
  size: z.enum(SIZES),
  color: z.string().min(1).max(40),
  quantity: z.number().int().min(1).max(50),
  designImage: z.string().min(1, "Design image is required").max(500),
  designNotes: z.string().trim().max(1000).optional().default(""),
  designMeta: z.union([z.string(), z.record(z.string(), z.unknown())]).optional(),
});

const schema = z.discriminatedUnion("itemType", [stockSchema, customSchema]);

export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const session = await getSession();
  let guestId = request.cookies.get("guest_id")?.value;
  const isNewGuest = !guestId;
  if (!session && !guestId) guestId = randomUUID();

  const cart = await getOrCreateCart(session?.sub ?? null, guestId ?? null);
  if (!cart) {
    return NextResponse.json({ error: "Could not create a cart" }, { status: 500 });
  }

  const data = parsed.data;

  if (data.itemType === "STOCK") {
    const product = await prisma.product.findFirst({
      where: { id: data.productId, active: true },
    });
    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

    const sizes = jsonArray(product.sizes);
    const colors = jsonArray(product.colors);
    if (!sizes.includes(data.size)) {
      return NextResponse.json({ error: `Size ${data.size} is not available` }, { status: 400 });
    }
    if (!colors.includes(data.color)) {
      return NextResponse.json({ error: `Colour ${data.color} is not available` }, { status: 400 });
    }
    if (product.stock < data.quantity) {
      return NextResponse.json(
        { error: `Only ${product.stock} left in stock. Festival stock is limited!` },
        { status: 409 }
      );
    }

    const existing = await prisma.cartItem.findFirst({
      where: {
        cartId: cart.id,
        itemType: "STOCK",
        productId: product.id,
        size: data.size,
        color: data.color,
      },
    });

    if (existing) {
      if (product.stock < existing.quantity + data.quantity) {
        return NextResponse.json(
          { error: `Only ${product.stock} left in stock. Festival stock is limited!` },
          { status: 409 }
        );
      }
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + data.quantity },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          itemType: "STOCK",
          productId: product.id,
          title: product.title,
          size: data.size,
          color: data.color,
          quantity: data.quantity,
          unitPrice: product.price,
        },
      });
    }
  } else {
    const unitPrice =
      data.color === "Black" ? CUSTOM_TEE_PRICE : CUSTOM_TEE_PREMIUM_PRICE;
    const designMeta =
      typeof data.designMeta === "string"
        ? data.designMeta
        : JSON.stringify(data.designMeta ?? {});

    await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        itemType: "CUSTOM",
        title: data.title,
        size: data.size,
        color: data.color,
        quantity: data.quantity,
        unitPrice,
        designImage: data.designImage,
        designNotes: data.designNotes,
        designMeta,
      },
    });
  }

  const updated = await getOrCreateCart(session?.sub ?? null, guestId ?? null);
  const response = NextResponse.json({ cart: serializeCart(updated!) });
  if (isNewGuest) setGuestCookie(response, guestId!);
  return response;
}