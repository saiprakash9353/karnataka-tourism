import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  assertSameOrigin,
  checkRateLimit,
  getClientIp,
  hashPassword,
  sanitizeText,
  timingSafeEqualString,
} from "@/lib/security";
import { createNotification, createSession, logAudit } from "@/lib/auth";
import {
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSION_DEFINITIONS,
  ROLE_NAMES,
} from "@/lib/permissions";

const setupSchema = z.object({
  fullName: z.string().min(2).max(100),
  email: z.string().email().max(150),
  phone: z.string().min(7).max(25),
  password: z
    .string()
    .min(10, "Owner password must be at least 10 characters")
    .max(100)
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  setupSecret: z.string().min(8),
});

async function ensureBootstrapRolesAndSettings() {
  const existingSettings = await prisma.platformSetting.findUnique({ where: { id: "global" } });
  const roleCount = await prisma.role.count();
  const permCount = await prisma.permission.count();
  if (existingSettings && roleCount >= 5 && permCount >= PERMISSION_DEFINITIONS.length) {
    return existingSettings;
  }

  const roleDefs = [
    { name: ROLE_NAMES.TOURIST, label: "Tourist", description: "Standard traveller account" },
    { name: ROLE_NAMES.COMMUNITY_MEMBER, label: "Local Community Member", description: "Community contributor" },
    { name: ROLE_NAMES.BUSINESS_OWNER, label: "Local Business Owner", description: "Local business manager" },
    { name: ROLE_NAMES.GUIDE, label: "Tourism Guide", description: "Verified tourism guide" },
    { name: ROLE_NAMES.SUPER_ADMIN, label: "Main Administrator (Owner)", description: "Platform owner & super admin" },
  ];

  const rolesMap: Record<string, string> = {};
  for (const r of roleDefs) {
    const role = await prisma.role.upsert({
      where: { name: r.name },
      update: {},
      create: { ...r, isSystem: true },
    });
    rolesMap[r.name] = role.id;
  }

  for (const p of PERMISSION_DEFINITIONS) {
    const perm = await prisma.permission.upsert({
      where: { key: p.key },
      update: {},
      create: p,
    });
    for (const [roleName, keys] of Object.entries(DEFAULT_ROLE_PERMISSIONS)) {
      const roleId = rolesMap[roleName];
      if (!roleId) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId, permissionId: perm.id } },
        update: {},
        create: { roleId, permissionId: perm.id, allowed: keys.includes(p.key) },
      });
    }
  }

  return prisma.platformSetting.upsert({
    where: { id: "global" },
    update: {},
    create: { id: "global", ownerInitialized: false },
  });
}

export async function GET() {
  try {
    const settings = await prisma.platformSetting.findUnique({
      where: { id: "global" },
      select: { ownerInitialized: true, initializedAt: true },
    });
    const ownerCount = await prisma.user.count({
      where: { role: { name: ROLE_NAMES.SUPER_ADMIN }, deletedAt: null },
    });
    const initialized = Boolean(settings?.ownerInitialized || ownerCount > 0);
    return NextResponse.json({
      dbConnected: true,
      ownerInitialized: initialized,
      initializedAt: settings?.initializedAt ?? null,
    });
  } catch {
    return NextResponse.json({
      dbConnected: false,
      ownerInitialized: false,
      initializedAt: null,
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const ip = getClientIp(req);
    const rate = checkRateLimit(`owner-setup:${ip}`, 5, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Too many attempts. Retry in ${rate.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const expectedSecret = process.env.OWNER_SETUP_SECRET;
    if (!expectedSecret) {
      return NextResponse.json(
        { error: "Owner setup secret is not configured on the server." },
        { status: 500 }
      );
    }

    const settings = await ensureBootstrapRolesAndSettings();
    const existingOwner = await prisma.user.findFirst({
      where: { role: { name: ROLE_NAMES.SUPER_ADMIN }, deletedAt: null },
    });

    if (settings.ownerInitialized || existingOwner) {
      await logAudit({
        action: "OWNER_SETUP_BLOCKED_ALREADY_INITIALIZED",
        entityType: "PlatformSetting",
        severity: "CRITICAL",
        ipAddress: ip,
      });
      return NextResponse.json(
        { error: "Platform owner has already been initialized. Setup is permanently disabled." },
        { status: 410 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = setupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid owner setup fields." },
        { status: 400 }
      );
    }

    if (!timingSafeEqualString(parsed.data.setupSecret, expectedSecret)) {
      await logAudit({
        action: "OWNER_SETUP_INVALID_SECRET",
        entityType: "PlatformSetting",
        severity: "CRITICAL",
        ipAddress: ip,
        details: { attemptedEmail: parsed.data.email.toLowerCase() },
      });
      return NextResponse.json({ error: "Invalid server setup secret." }, { status: 403 });
    }

    const normalizedEmail = parsed.data.email.toLowerCase().trim();
    const emailConflict = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (emailConflict) {
      return NextResponse.json(
        { error: "This email is already registered to a non-owner account." },
        { status: 409 }
      );
    }

    const superAdminRole = await prisma.role.findUnique({
      where: { name: ROLE_NAMES.SUPER_ADMIN },
    });
    if (!superAdminRole) {
      return NextResponse.json({ error: "Super Admin role missing." }, { status: 500 });
    }

    const owner = await prisma.$transaction(async (tx) => {
      // Atomic check inside transaction
      const currentSettings = await tx.platformSetting.findUnique({ where: { id: "global" } });
      if (currentSettings?.ownerInitialized) {
        throw new Error("ALREADY_INITIALIZED");
      }

      const createdOwner = await tx.user.create({
        data: {
          fullName: sanitizeText(parsed.data.fullName),
          email: normalizedEmail,
          phone: sanitizeText(parsed.data.phone),
          passwordHash: hashPassword(parsed.data.password),
          roleId: superAdminRole.id,
          status: "ACTIVE",
          emailVerified: true,
          uploadLimitMb: 50,
          maxUploads: 500,
          contributionScore: 100,
        },
      });

      await tx.platformSetting.update({
        where: { id: "global" },
        data: {
          ownerInitialized: true,
          initializedAt: new Date(),
        },
      });

      return createdOwner;
    });

    await createSession(owner.id, req);

    await createNotification({
      userId: owner.id,
      type: "APPROVAL",
      title: "Owner Control Centre Initialized",
      message:
        "You have been verified as the Main Administrator (Owner). First-time setup is now locked.",
      link: "/admin/dashboard",
    });

    await logAudit({
      actorId: owner.id,
      action: "OWNER_INITIALIZED",
      entityType: "User",
      entityId: owner.id,
      severity: "CRITICAL",
      ipAddress: ip,
      details: { email: owner.email },
    });

    return NextResponse.json(
      {
        message: "Platform Owner initialized successfully. Redirecting to Owner Control Centre.",
        redirectTo: "/admin/dashboard",
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "ALREADY_INITIALIZED") {
      return NextResponse.json(
        { error: "Platform owner has already been initialized." },
        { status: 410 }
      );
    }
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("Can't reach database server") || msg.includes("P1001")) {
      return NextResponse.json(
        { error: "Database is not running. Start PostgreSQL first (npm.cmd run db:local)." },
        { status: 503 }
      );
    }
    console.error("[OWNER_SETUP_ERROR]", err);
    return NextResponse.json({ error: "Owner initialization failed." }, { status: 500 });
  }
}
