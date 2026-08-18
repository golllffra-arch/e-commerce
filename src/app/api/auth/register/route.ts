import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { signSession } from "@/lib/auth";
import { setSessionCookie, setGuestCookie } from "@/lib/cookies";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { newGuestId, mergeGuestCart } from "@/lib/cart";

const schema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
  email: z.string().trim().email("Enter a valid email").max(120),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
  phone: z
    .string()
    .trim()
    .regex(/^(98|97)\d{8}$/, "Enter a valid Nepali mobile number (e.g. 98XXXXXXXX)")
    .optional()
    .or(z.literal("")),
});

export async function POST(request: NextRequest) {
  const ip = clientIp(request);
  const limit = rateLimit(`register:${ip}`, 10);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many attempts. Try again later." },
      { status: 429 }
    );
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const { name, email, password, phone } = parsed.data;

  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email: email.toLowerCase() }, ...(phone ? [{ phone }] : [])],
    },
  });
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email or phone already exists" },
      { status: 409 }
    );
  }

  const user = await prisma.user.create({
    data: {
      name,
      email: email.toLowerCase(),
      phone: phone || null,
      passwordHash: await bcrypt.hash(password, 10),
    },
  });

  const token = await signSession({
    sub: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  });

  const guestId = request.cookies.get("guest_id")?.value;
  if (guestId) await mergeGuestCart(user.id, guestId);

  const response = NextResponse.json(
    {
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    },
    { status: 201 }
  );
  setSessionCookie(response, token);
  if (!request.cookies.get("guest_id")?.value) {
    setGuestCookie(response, newGuestId());
  }
  return response;
}