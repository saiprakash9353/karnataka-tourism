import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { AuditSeverity, UserStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { generateToken, hashToken, getClientIp } from "@/lib/security";
import { resolveUserPermissions, ROLE_NAMES } from "@/lib/permissions";

export const SESSION_COOKIE_NAME = "ct_session";
const SESSION_TTL_DAYS = 7;

export interface AuthenticatedUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  profilePictureUrl: string | null;
  bio: string | null;
  roleId: string;
  roleName: string;
  roleLabel: string;
  status: UserStatus;
  emailVerified: boolean;
  preferredLanguage: string;
  mediaConsent: string;
  uploadLimitMb: number;
  maxUploads: number;
  contributionScore: number;
  permissions: string[];
  deniedByPlatform: string[];
}

export class AuthError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 401) {
    super(message);
    this.statusCode = statusCode;
  }
}

export async function createSession(
  userId: string,
  req?: NextRequest
): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = generateToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await prisma.session.create({
    data: {
      tokenHash,
      userId,
      ipAddress: req ? getClientIp(req) : null,
      userAgent: req ? req.headers.get("user-agent")?.slice(0, 250) ?? null : null,
      expiresAt,
    },
  });

  const isHttps =
    req?.headers.get("x-forwarded-proto") === "https" ||
    req?.nextUrl?.protocol === "https:";

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: Boolean(isHttps),
    path: "/",
    expires: expiresAt,
  });

  return { rawToken, expiresAt };
}

export async function revokeCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    await prisma.session.updateMany({
      where: { tokenHash: hashToken(rawToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!rawToken) return null;

    const session = await prisma.session.findUnique({
      where: { tokenHash: hashToken(rawToken) },
      include: {
        user: {
          include: {
            role: true,
          },
        },
      },
    });

    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      return null;
    }

    const user = session.user;
    if (!user || user.status !== "ACTIVE" || user.deletedAt) {
      return null;
    }

    const { permissions, deniedByPlatform } = await resolveUserPermissions(user.id);

    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      profilePictureUrl: user.profilePictureUrl,
      bio: user.bio,
      roleId: user.roleId,
      roleName: user.role.name,
      roleLabel: user.role.label,
      status: user.status,
      emailVerified: user.emailVerified,
      preferredLanguage: user.preferredLanguage,
      mediaConsent: user.mediaConsent,
      uploadLimitMb: user.uploadLimitMb,
      maxUploads: user.maxUploads,
      contributionScore: user.contributionScore,
      permissions,
      deniedByPlatform,
    };
  } catch {
    return null;
  }
}

export async function requireAuth(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthError("Authentication required. Please sign in.", 401);
  }
  return user;
}

export async function requireRole(allowedRoles: string[]): Promise<AuthenticatedUser> {
  const user = await requireAuth();
  if (!allowedRoles.includes(user.roleName)) {
    throw new AuthError("Access denied for your account role.", 403);
  }
  return user;
}

export async function requirePermission(permissionKey: string): Promise<AuthenticatedUser> {
  const user = await requireAuth();
  if (user.roleName === ROLE_NAMES.SUPER_ADMIN) {
    return user;
  }
  if (!user.permissions.includes(permissionKey)) {
    throw new AuthError(
      `Permission denied: missing "${permissionKey}" capability.`,
      403
    );
  }
  return user;
}

export function handleApiError(err: unknown) {
  if (err instanceof AuthError) {
    return NextResponse.json({ error: err.message }, { status: err.statusCode });
  }
  console.error("[API_ERROR]", err);
  return NextResponse.json(
    { error: "An unexpected server error occurred." },
    { status: 500 }
  );
}

export async function logAudit(params: {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  severity?: AuditSeverity;
  ipAddress?: string | null;
  details?: Record<string, unknown>;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        severity: params.severity ?? "INFO",
        ipAddress: params.ipAddress ?? null,
        detailsJson: params.details ? JSON.stringify(params.details) : null,
      },
    });
  } catch (e) {
    console.error("[AUDIT_LOG_ERROR]", e);
  }
}

export async function createNotification(params: {
  userId: string;
  type: string;
  title: string;
  message: string;
  link?: string;
}) {
  try {
    await prisma.notification.create({
      data: {
        userId: params.userId,
        type: params.type,
        title: params.title,
        message: params.message,
        link: params.link ?? null,
      },
    });
  } catch (e) {
    console.error("[NOTIFICATION_ERROR]", e);
  }
}
