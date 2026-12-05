import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  assertSameOrigin,
  checkRateLimit,
  getClientIp,
  hashPassword,
  timingSafeEqualString,
} from "@/lib/security";
import { logAudit } from "@/lib/auth";
import { ROLE_NAMES } from "@/lib/permissions";

const recoverSchema = z.object({
  email: z.string().email(),
  recoverySecret: z.string().min(8),
  newPassword: z
    .string()
    .min(10)
    .max(100)
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
});

export async function POST(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const ip = getClientIp(req);
    const rate = checkRateLimit(`owner-recover:${ip}`, 5, 60_000);
    if (!rate.allowed) {
      return NextResponse.json({ error: "Too many recovery attempts." }, { status: 429 });
    }

    const expectedSecret = process.env.OWNER_RECOVERY_SECRET;
    if (!expectedSecret) {
      return NextResponse.json({ error: "Owner recovery is not configured." }, { status: 500 });
    }

    const body = await req.json().catch(() => null);
    const parsed = recoverSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid recovery payload." },
        { status: 400 }
      );
    }

    if (!timingSafeEqualString(parsed.data.recoverySecret, expectedSecret)) {
      await logAudit({
        action: "OWNER_RECOVERY_INVALID_SECRET",
        entityType: "User",
        severity: "CRITICAL",
        ipAddress: ip,
        details: { email: parsed.data.email.toLowerCase() },
      });
      return NextResponse.json({ error: "Invalid owner recovery secret." }, { status: 403 });
    }

    const owner = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase().trim() },
      include: { role: true },
    });

    if (!owner || owner.role.name !== ROLE_NAMES.SUPER_ADMIN) {
      return NextResponse.json({ error: "Owner account not found." }, { status: 404 });
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: owner.id },
        data: {
          passwordHash: hashPassword(parsed.data.newPassword),
          status: "ACTIVE",
          failedLoginCount: 0,
          lockedUntil: null,
        },
      }),
      prisma.session.updateMany({
        where: { userId: owner.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    await logAudit({
      actorId: owner.id,
      action: "OWNER_RECOVERED",
      entityType: "User",
      entityId: owner.id,
      severity: "CRITICAL",
      ipAddress: ip,
    });

    return NextResponse.json({
      message: "Owner credentials recovered and active sessions reset. Please sign in at /admin/login.",
    });
  } catch (err) {
    console.error("[OWNER_RECOVER_ERROR]", err);
    return NextResponse.json({ error: "Owner recovery failed." }, { status: 500 });
  }
}
