import { prisma } from "./prisma";
import { jsonArray } from "./json";
import { deliveryFeeForCity, FREE_DELIVERY_THRESHOLD } from "./constants";
import { randomUUID } from "crypto";

export type SerializedCartItem = {
  id: string;
  itemType: "STOCK" | "CUSTOM";
  title: string;
  productId: string | null;
  size: string | null;
  color: string | null;
  quantity: number;
  unitPrice: number;
  designImage: string | null;
  designNotes: string | null;
  designMeta: object | null;
  stockLeft: number | null;
  image: string | null;
};

export type SerializedCart = {
  items: SerializedCartItem[];
  subtotal: number;
  count: number;
};

export async function getCart(userId: string | null, guestId: string | null) {
  const where = userId ? { userId } : guestId ? { guestId } : null;
  if (!where) return null;
  return prisma.cart.findUnique({
    where,
    include: { items: { include: { product: true }, orderBy: { createdAt: "asc" } } },
  });
}

export async function getOrCreateCart(userId: string | null, guestId: string | null) {
  const existing = await getCart(userId, guestId);
  if (existing) return existing;

  if (!userId && !guestId) return null;

  return prisma.cart.create({
    data: userId ? { userId } : { guestId },
    include: { items: { include: { product: true }, orderBy: { createdAt: "asc" } } },
  });
}

export function serializeCart(cart: {
  items: Array<{
    id: string;
    itemType: string;
    title: string;
    productId: string | null;
    size: string | null;
    color: string | null;
    quantity: number;
    unitPrice: number;
    designImage: string | null;
    designNotes: string | null;
    designMeta: string | null;
    product?: { stock: number; active: boolean; images: string } | null;
  }>;
}): SerializedCart {
  const items: SerializedCartItem[] = cart.items.map((i) => ({
    id: i.id,
    itemType: i.itemType as "STOCK" | "CUSTOM",
    title: i.title,
    productId: i.productId,
    size: i.size,
    color: i.color,
    quantity: i.quantity,
    unitPrice: i.unitPrice,
    designImage: i.designImage,
    designNotes: i.designNotes,
    designMeta: i.designMeta ? tryParse(i.designMeta) : null,
    stockLeft: i.product ? i.product.stock : null,
    image: i.product ? jsonArray(i.product.images)[0] ?? null : null,
  }));
  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const count = items.reduce((sum, i) => sum + i.quantity, 0);
  return { items, subtotal, count };
}

export function deliveryFee(subtotal: number, city: string | null): number {
  if (!city) return 0;
  if (subtotal >= FREE_DELIVERY_THRESHOLD) return 0;
  return deliveryFeeForCity(city) ?? 0;
}

/** Merges a guest cart into the user cart (same item → quantity summed). */
export async function mergeGuestCart(userId: string, guestId: string) {
  const [userCart, guestCart] = await Promise.all([
    getCart(userId, null),
    getCart(null, guestId),
  ]);
  if (!guestCart || guestCart.items.length === 0) return;

  const userCartId = userCart?.id ?? (await getOrCreateCart(userId, null))!.id;

  for (const guestItem of guestCart.items) {
    const existing = await prisma.cartItem.findFirst({
      where: {
        cartId: userCartId,
        itemType: guestItem.itemType,
        productId: guestItem.productId,
        size: guestItem.size ?? null,
        color: guestItem.color ?? null,
        designImage: guestItem.designImage ?? null,
      },
    });
    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + guestItem.quantity },
      });
    } else {
      await prisma.cartItem.update({
        where: { id: guestItem.id },
        data: { cartId: userCartId },
      });
    }
  }

  await prisma.cart.deleteMany({ where: { id: guestCart.id } });
}

export function newGuestId(): string {
  return randomUUID();
}

function tryParse(raw: string): object | null {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export { jsonArray };
export { prisma };