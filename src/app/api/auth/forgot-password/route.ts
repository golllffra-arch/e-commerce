import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { rateLimit, clientIp } from "@/lib/rate-limit";

const schema = z.object({
  email: z.string().trim().email().max(120),
});

export async function POST(request: NextRequest) {
  const ip = clientIp(request);
  const limit = rateLimit(`forgot:${ip}`, 5);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many attempts. Try again later." },
      { status: 429 }
    );
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid email" }, { status: 422 });

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
  });

  if (user) {
    const token = randomUUID() + randomUUID() + randomUUID();
    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken: token, resetTokenExpiry: new Date(Date.now() + 60 * 60 * 1000) },
    });

    if (process.env.NODE_ENV === "production") {
      // TODO: wire an email provider (Resend/SendGrid) here and email the reset link.
      console.log(`[reset] ${user.email} -> /account/reset-password?token=${token}`);
    } else {
      // Dev convenience: return the link so it can be tested without email infra.
      return NextResponse.json({
        ok: true,
        devResetUrl: `${process.env.APP_URL}/account/reset-password?token=${token}`,
        message: "Reset link generated (dev mode).",
      });
    }
  }

  return NextResponse.json({
    ok: true,
    message: "If an account exists for that email, a reset link has been sent.",
  });
}