import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  assertSameOrigin,
  checkRateLimit,
  getClientIp,
  verifyPassword,
} from "@/lib/security";
import { createSession, logAudit } from "@/lib/auth";
import { ROLE_NAMES } from "@/lib/permissions";

const adminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const ip = getClientIp(req);
    const rate = checkRateLimit(`admin-login:${ip}`, 8, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Rate limit exceeded. Retry in ${rate.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = adminLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Email and password required." }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase().trim();
    const user = await prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });

    if (!user || user.deletedAt) {
      await logAudit({
        action: "ADMIN_LOGIN_UNKNOWN_ACCOUNT",
        entityType: "User",
        severity: "WARNING",
        ipAddress: ip,
        details: { email },
      });
      return NextResponse.json({ error: "Invalid administrator credentials." }, { status: 401 });
    }

    if (user.role.name !== ROLE_NAMES.SUPER_ADMIN) {
      await logAudit({
        actorId: user.id,
        action: "ADMIN_LOGIN_UNAUTHORIZED_ROLE",
        entityType: "User",
        entityId: user.id,
        severity: "CRITICAL",
        ipAddress: ip,
        details: { role: user.role.name, email },
      });
      return NextResponse.json(
        { error: "Access denied. This portal is restricted to the Platform Owner." },
        { status: 403 }
      );
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      return NextResponse.json(
        { error: "Owner account temporarily locked. Use protected Owner Recovery if needed." },
        { status: 423 }
      );
    }

    if (user.status !== "ACTIVE") {
      return NextResponse.json({ error: "Administrator account is not active." }, { status: 403 });
    }

    const valid = verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      const nextCount = user.failedLoginCount + 1;
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginCount: nextCount,
          lockedUntil: nextCount >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null,
        },
      });
      await logAudit({
        actorId: user.id,
        action: "ADMIN_LOGIN_FAILED_PASSWORD",
        entityType: "User",
        entityId: user.id,
        severity: "CRITICAL",
        ipAddress: ip,
        details: { attempts: nextCount },
      });
      return NextResponse.json({ error: "Invalid administrator credentials." }, { status: 401 });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginCount: 0,
        lockedUntil: null,
        lastLoginAt: new Date(),
      },
    });

    await createSession(user.id, req);

    await logAudit({
      actorId: user.id,
      action: "ADMIN_LOGIN_SUCCESS",
      entityType: "User",
      entityId: user.id,
      severity: "INFO",
      ipAddress: ip,
    });

    return NextResponse.json({
      message: "Owner authenticated successfully.",
      redirectTo: "/admin/dashboard",
    });
  } catch (err) {
    console.error("[ADMIN_LOGIN_ERROR]", err);
    return NextResponse.json({ error: "Admin login failed." }, { status: 500 });
  }
}
