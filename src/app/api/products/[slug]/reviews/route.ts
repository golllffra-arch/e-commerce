import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const schema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3).max(1000).optional().default(""),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const product = await prisma.product.findUnique({ where: { slug, active: true } });
  if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  const reviews = await prisma.review.findMany({
    where: { productId: product.id },
    include: { user: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ reviews });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Please log in to leave a review" }, { status: 401 });
  }

  const { slug } = await params;
  const product = await prisma.product.findUnique({ where: { slug, active: true } });
  if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const existing = await prisma.review.findUnique({
    where: { productId_userId: { productId: product.id, userId: session.sub } },
  });
  if (existing) {
    return NextResponse.json(
      { error: "You have already reviewed this design" },
      { status: 409 }
    );
  }

  const review = await prisma.review.create({
    data: {
      productId: product.id,
      userId: session.sub,
      rating: parsed.data.rating,
      comment: parsed.data.comment || null,
    },
    include: { user: { select: { name: true } } },
  });

  return NextResponse.json({ review }, { status: 201 });
}