import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  assertSameOrigin,
  checkRateLimit,
  generateToken,
  getClientIp,
  hashPassword,
  hashToken,
  sanitizeText,
} from "@/lib/security";
import { createNotification, createSession, logAudit } from "@/lib/auth";
import { PUBLIC_SIGNUP_ROLES, ROLE_NAMES } from "@/lib/permissions";

const signupSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters").max(100),
  email: z.string().email("Please enter a valid email address").max(150),
  phone: z.string().min(7, "Please enter a valid phone number").max(25),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100)
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  userType: z.string(),
  profilePictureUrl: z.string().max(300).optional().nullable(),
  preferredLanguage: z.enum(["en", "kn", "hi"]).optional(),
});

export async function POST(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const ip = getClientIp(req);
    const rate = checkRateLimit(`signup:${ip}`, 10, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Too many signup attempts. Try again in ${rate.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid signup data." },
        { status: 400 }
      );
    }

    const { fullName, email, phone, password, userType, profilePictureUrl, preferredLanguage } =
      parsed.data;

    // Strictly block self-assignment to SUPER_ADMIN or any non-public role
    if (
      userType === ROLE_NAMES.SUPER_ADMIN ||
      !(PUBLIC_SIGNUP_ROLES as readonly string[]).includes(userType)
    ) {
      await logAudit({
        action: "PRIVILEGE_ESCALATION_ATTEMPT",
        entityType: "User",
        severity: "CRITICAL",
        ipAddress: ip,
        details: { attemptedRole: userType, email: email.toLowerCase() },
      });
      return NextResponse.json(
        { error: "Selected account role is not permitted during public registration." },
        { status: 403 }
      );
    }

    const settings = await prisma.platformSetting.findUnique({ where: { id: "global" } });
    if (settings && !settings.allowRegistration) {
      return NextResponse.json(
        { error: "New user registrations are currently paused by the administrator." },
        { status: 403 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const role = await prisma.role.findUnique({ where: { name: userType } });
    if (!role) {
      return NextResponse.json(
        { error: "Role configuration missing. Please run database initialization." },
        { status: 500 }
      );
    }

    const verifyToken = generateToken(24);
    const requireVerify = settings?.requireEmailVerification ?? false;

    const user = await prisma.user.create({
      data: {
        fullName: sanitizeText(fullName),
        email: normalizedEmail,
        phone: sanitizeText(phone),
        passwordHash: hashPassword(password),
        profilePictureUrl: profilePictureUrl || null,
        roleId: role.id,
        status: "ACTIVE",
        emailVerified: !requireVerify,
        emailVerifyTokenHash: hashToken(verifyToken),
        emailVerifyExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
        preferredLanguage: preferredLanguage || "en",
        maxUploads: settings?.defaultUserMaxUploads ?? 25,
      },
      include: { role: true },
    });

    await createSession(user.id, req);

    await createNotification({
      userId: user.id,
      type: "REGISTRATION",
      title: `Welcome to ${settings?.platformName ?? "NammaGram"}, ${user.fullName}!`,
      message: requireVerify
        ? "Please verify your email address to unlock all community features."
        : `Your ${role.label} account is active. Explore destinations and connect with the community.`,
      link: "/dashboard",
    });

    // Notify Super Admin if initialized
    const admins = await prisma.user.findMany({
      where: { role: { name: ROLE_NAMES.SUPER_ADMIN }, status: "ACTIVE" },
      select: { id: true },
    });
    for (const admin of admins) {
      await createNotification({
        userId: admin.id,
        type: "REGISTRATION",
        title: "New User Registered",
        message: `${user.fullName} joined as ${role.label} (${user.email}).`,
        link: "/admin/users",
      });
    }

    await logAudit({
      actorId: user.id,
      action: "USER_SIGNUP",
      entityType: "User",
      entityId: user.id,
      severity: "INFO",
      ipAddress: ip,
      details: { role: role.name, email: user.email },
    });

    return NextResponse.json(
      {
        message: "Account created successfully.",
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          roleName: role.name,
          roleLabel: role.label,
          emailVerified: user.emailVerified,
        },
        verificationLink: `/verify-email?token=${verifyToken}`,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[SIGNUP_ERROR]", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
