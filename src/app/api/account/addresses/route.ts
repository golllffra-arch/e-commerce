import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const schema = z.object({
  label: z.string().trim().max(30).optional().default("Home"),
  fullName: z.string().trim().min(2).max(60),
  phone: z.string().trim().regex(/^9[78]\d{8}$/),
  city: z.enum(["Kathmandu", "Lalitpur", "Bhaktapur"]),
  street: z.string().trim().min(5).max(200),
});

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const addresses = await prisma.address.findMany({
    where: { userId: session.sub },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ addresses });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const data = parsed.data;
  const count = await prisma.address.count({ where: { userId: session.sub } });
  if (count >= 10) {
    return NextResponse.json({ error: "Maximum 10 saved addresses" }, { status: 400 });
  }

  const address = await prisma.address.create({
    data: {
      userId: session.sub,
      label: data.label,
      fullName: data.fullName,
      phone: data.phone,
      city: data.city,
      street: data.street,
      ...(count === 0 ? { isDefault: true } : {}),
    },
  });
  return NextResponse.json({ address }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await request.json().catch(() => ({}));
  if (typeof id !== "string") {
    return NextResponse.json({ error: "Address id missing" }, { status: 422 });
  }
  const address = await prisma.address.findFirst({ where: { id, userId: session.sub } });
  if (!address) return NextResponse.json({ error: "Address not found" }, { status: 404 });
  await prisma.address.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}