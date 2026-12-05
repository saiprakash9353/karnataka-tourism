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

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const ip = getClientIp(req);
    const rate = checkRateLimit(`login:${ip}`, 15, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Too many login attempts. Retry in ${rate.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Valid email and password required." }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase().trim();
    const user = await prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });

    if (!user || user.deletedAt) {
      await logAudit({
        action: "LOGIN_FAILED_UNKNOWN",
        entityType: "User",
        severity: "WARNING",
        ipAddress: ip,
        details: { email },
      });
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    // Owner / Super Admin must authenticate via dedicated /admin/login route
    if (user.role.name === ROLE_NAMES.SUPER_ADMIN) {
      return NextResponse.json(
        {
          error:
            "Administrator accounts must sign in through the dedicated Owner Control Login (/admin/login).",
          redirectTo: "/admin/login",
        },
        { status: 403 }
      );
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      return NextResponse.json(
        { error: "Account temporarily locked due to repeated failed attempts. Try again later." },
        { status: 423 }
      );
    }

    if (user.status === "SUSPENDED" || user.status === "BLOCKED") {
      return NextResponse.json(
        { error: `Your account is currently ${user.status.toLowerCase()}. Contact platform support.` },
        { status: 403 }
      );
    }

    const valid = verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      const nextCount = user.failedLoginCount + 1;
      const shouldLock = nextCount >= 5;
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginCount: nextCount,
          lockedUntil: shouldLock ? new Date(Date.now() + 15 * 60 * 1000) : null,
        },
      });
      await logAudit({
        actorId: user.id,
        action: shouldLock ? "ACCOUNT_LOCKED_BRUTE_FORCE" : "LOGIN_FAILED_PASSWORD",
        entityType: "User",
        entityId: user.id,
        severity: shouldLock ? "CRITICAL" : "WARNING",
        ipAddress: ip,
        details: { failedAttempts: nextCount },
      });
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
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
      action: "USER_LOGIN",
      entityType: "User",
      entityId: user.id,
      severity: "INFO",
      ipAddress: ip,
      details: { role: user.role.name },
    });

    const redirectMap: Record<string, string> = {
      BUSINESS_OWNER: "/business/dashboard",
      GUIDE: "/dashboard",
      COMMUNITY_MEMBER: "/dashboard",
      TOURIST: "/dashboard",
    };

    return NextResponse.json({
      message: "Signed in successfully.",
      redirectTo: redirectMap[user.role.name] || "/dashboard",
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        roleName: user.role.name,
        roleLabel: user.role.label,
      },
    });
  } catch (err) {
    console.error("[LOGIN_ERROR]", err);
    return NextResponse.json({ error: "Sign in failed." }, { status: 500 });
  }
}
