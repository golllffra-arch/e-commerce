import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { signSession } from "@/lib/auth";
import { setSessionCookie, setGuestCookie } from "@/lib/cookies";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { mergeGuestCart, newGuestId } from "@/lib/cart";

const schema = z.object({
  email: z.string().trim().email().max(120),
  password: z.string().min(1).max(100),
});

export async function POST(request: NextRequest) {
  const ip = clientIp(request);
  const limit = rateLimit(`login:${ip}`, 10);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many attempts. Try again later." },
      { status: 429 }
    );
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 422 });
  }

  const { email, password } = parsed.data;
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return NextResponse.json(
      { error: "Incorrect email or password" },
      { status: 401 }
    );
  }

  const token = await signSession({
    sub: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  });

  const guestId = request.cookies.get("guest_id")?.value;
  if (guestId) await mergeGuestCart(user.id, guestId);

  const response = NextResponse.json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
  setSessionCookie(response, token);
  if (!request.cookies.get("guest_id")?.value) {
    setGuestCookie(response, newGuestId());
  }
  return response;
}