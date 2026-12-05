import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, generateToken, getClientIp, hashToken } from "@/lib/security";
import { logAudit } from "@/lib/auth";

const schema = z.object({
  email: z.string().email(),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rate = checkRateLimit(`forgot:${ip}`, 8, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many requests. Please wait." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Valid email is required." }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase().trim();
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || user.deletedAt) {
    return NextResponse.json({
      message: "If an account exists for that email, a password reset link has been generated.",
    });
  }

  const rawToken = generateToken(24);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetTokenHash: hashToken(rawToken),
      resetTokenExpires: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  await logAudit({
    actorId: user.id,
    action: "PASSWORD_RESET_REQUESTED",
    entityType: "User",
    entityId: user.id,
    severity: "INFO",
    ipAddress: ip,
  });

  return NextResponse.json({
    message: "Password reset link generated (valid for 1 hour).",
    resetLink: `/reset-password?token=${rawToken}`,
  });
}
