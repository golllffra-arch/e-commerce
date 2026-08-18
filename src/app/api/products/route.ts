import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { jsonArray, stringifyArray } from "@/lib/json";
import { slugify } from "@/lib/utils";

const querySchema = z.object({
  category: z.enum(["DASHAIN", "TIHAR", "BOTH"]).optional(),
  size: z.string().max(10).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  q: z.string().trim().max(100).optional(),
  sort: z.enum(["newest", "price-asc", "price-desc", "popular"]).optional(),
  featured: z.coerce.boolean().optional(),
  admin: z.coerce.boolean().optional(),
});

const createSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .transform((s) => slugify(s)),
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(4000),
  category: z.enum(["DASHAIN", "TIHAR", "BOTH"]),
  price: z.number().int().min(0),
  comparePrice: z.number().int().min(0).nullable().optional(),
  colors: z.array(z.string().min(1).max(40)).min(1).max(12),
  sizes: z.array(z.string().min(1).max(5)).min(1).max(10),
  images: z.array(z.string().min(1).max(500)).min(1).max(12),
  stock: z.number().int().min(0).max(100000),
  featured: z.boolean().optional().default(false),
  active: z.boolean().optional().default(true),
});

export async function GET(request: NextRequest) {
  const params = querySchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams)
  );
  if (!params.success) {
    return NextResponse.json({ error: "Invalid filters" }, { status: 422 });
  }
  const f = params.data;

  const where: Record<string, unknown> = {
    ...(f.admin ? {} : { active: true }),
    ...(f.category ? { category: f.category } : {}),
    ...(f.featured ? { featured: true } : {}),
  };
  if (f.q) where.title = { contains: f.q };
  if (f.minPrice !== undefined || f.maxPrice !== undefined) {
    where.price = {
      ...(f.minPrice !== undefined ? { gte: f.minPrice } : {}),
      ...(f.maxPrice !== undefined ? { lte: f.maxPrice } : {}),
    };
  }

  const orderBy: Record<string, string> =
    f.sort === "price-asc"
      ? { price: "asc" }
      : f.sort === "price-desc"
        ? { price: "desc" }
        : f.sort === "popular"
          ? { createdAt: "desc" }
          : { createdAt: "desc" };

  const products = await prisma.product.findMany({
    where: {
      ...where,
      ...(f.size
        ? {
            sizes: {
              contains: f.size,
            },
          }
        : {}),
    } as never,
    orderBy,
    take: 60,
    include: { reviews: { select: { rating: true } } },
  });

  const list = products.map((p) => {
    const reviews = p.reviews;
    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      description: p.description,
      category: p.category,
      price: p.price,
      comparePrice: p.comparePrice,
      colors: jsonArray(p.colors),
      sizes: jsonArray(p.sizes),
      images: jsonArray(p.images),
      stock: p.stock,
      featured: p.featured,
      active: p.active,
      rating:
        reviews.length > 0
          ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
          : null,
      reviewCount: reviews.length,
    };
  });

  return NextResponse.json({ products: list });
}

export async function POST(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }
  const data = parsed.data;

  const existing = await prisma.product.findUnique({ where: { slug: data.slug } });
  if (existing) {
    return NextResponse.json(
      { error: `Slug "${data.slug}" is already in use` },
      { status: 409 }
    );
  }

  const product = await prisma.product.create({
    data: {
      slug: data.slug,
      title: data.title,
      description: data.description,
      category: data.category,
      price: data.price,
      comparePrice: data.comparePrice ?? null,
      colors: stringifyArray(data.colors),
      sizes: stringifyArray(data.sizes),
      images: stringifyArray(data.images),
      stock: data.stock,
      featured: data.featured,
      active: data.active,
    },
  });

  return NextResponse.json({ product }, { status: 201 });
}