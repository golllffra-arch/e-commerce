import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { jsonArray, stringifyArray } from "@/lib/json";
import { slugify } from "@/lib/utils";

const updateSchema = z.object({
  slug: z.string().trim().min(2).max(80).transform((s) => slugify(s)).optional(),
  title: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(10).max(4000).optional(),
  category: z.enum(["DASHAIN", "TIHAR", "BOTH"]).optional(),
  price: z.number().int().min(0).optional(),
  comparePrice: z.number().int().min(0).nullable().optional(),
  colors: z.array(z.string().min(1).max(40)).min(1).max(12).optional(),
  sizes: z.array(z.string().min(1).max(5)).min(1).max(10).optional(),
  images: z.array(z.string().min(1).max(500)).min(1).max(12).optional(),
  stock: z.number().int().min(0).max(100000).optional(),
  featured: z.boolean().optional(),
  active: z.boolean().optional(),
});

async function findByRef(ref: string, admin = false) {
  return prisma.product.findFirst({
    where: { OR: [{ id: ref }, { slug: ref }], ...(admin ? {} : { active: true }) },
    include: {
      reviews: { include: { user: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
    },
  });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const admin = request.nextUrl.searchParams.get("admin") === "true";

  const product = await findByRef(slug, admin);
  if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  const { reviews, ...rest } = product;
  return NextResponse.json({
    product: {
      ...rest,
      colors: jsonArray(product.colors),
      sizes: jsonArray(product.sizes),
      images: jsonArray(product.images),
      rating:
        reviews.length > 0
          ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
          : null,
      reviewCount: reviews.length,
      reviews,
    },
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { slug } = await params;
  const existing = await findByRef(slug, true);
  if (!existing) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }
  const data = parsed.data;

  if (data.slug && data.slug !== existing.slug) {
    const clash = await prisma.product.findUnique({ where: { slug: data.slug } });
    if (clash) {
      return NextResponse.json({ error: `Slug "${data.slug}" is already in use` }, { status: 409 });
    }
  }

  const product = await prisma.product.update({
    where: { id: existing.id },
    data: {
      ...(data.slug ? { slug: data.slug } : {}),
      ...(data.title ? { title: data.title } : {}),
      ...(data.description ? { description: data.description } : {}),
      ...(data.category ? { category: data.category } : {}),
      ...(data.price !== undefined ? { price: data.price } : {}),
      ...("comparePrice" in data ? { comparePrice: data.comparePrice ?? null } : {}),
      ...(data.colors ? { colors: stringifyArray(data.colors) } : {}),
      ...(data.sizes ? { sizes: stringifyArray(data.sizes) } : {}),
      ...(data.images ? { images: stringifyArray(data.images) } : {}),
      ...(data.stock !== undefined ? { stock: data.stock } : {}),
      ...(data.featured !== undefined ? { featured: data.featured } : {}),
      ...(data.active !== undefined ? { active: data.active } : {}),
    },
  });

  return NextResponse.json({ product });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { slug } = await params;
  const existing = await findByRef(slug, true);
  if (!existing) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  await prisma.product.delete({ where: { id: existing.id } });
  return NextResponse.json({ ok: true });
}