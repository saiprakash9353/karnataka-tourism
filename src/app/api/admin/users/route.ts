import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createNotification, handleApiError, logAudit, requirePermission } from "@/lib/auth";
import { PERMISSION_KEYS, ROLE_NAMES } from "@/lib/permissions";
import { assertSameOrigin, getClientIp } from "@/lib/security";

export async function GET(req: NextRequest) {
  try {
    await requirePermission(PERMISSION_KEYS.MANAGE_USERS);
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("q")?.trim() || "";
    const roleFilter = searchParams.get("role") || "";
    const statusFilter = searchParams.get("status") || "";

    const users = await prisma.user.findMany({
      where: {
        ...(statusFilter === "DELETED" ? {} : { deletedAt: null }),
        ...(search
          ? {
              OR: [
                { fullName: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
                { phone: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
        ...(roleFilter ? { role: { name: roleFilter } } : {}),
        ...(statusFilter ? { status: statusFilter as "ACTIVE" | "PENDING" | "SUSPENDED" | "BLOCKED" | "DELETED" } : {}),
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        profilePictureUrl: true,
        status: true,
        emailVerified: true,
        contributionScore: true,
        uploadLimitMb: true,
        maxUploads: true,
        failedLoginCount: true,
        lastLoginAt: true,
        createdAt: true,
        deletedAt: true,
        role: { select: { id: true, name: true, label: true } },
        userPermissions: {
          include: { permission: { select: { id: true, key: true, label: true } } },
        },
        _count: {
          select: {
            submittedDestinations: true,
            businesses: true,
            reviews: true,
            mediaUploads: true,
            auditLogs: true,
          },
        },
      },
    });

    const roles = await prisma.role.findMany({ orderBy: { name: "asc" } });
    return NextResponse.json({ users, roles });
  } catch (err) {
    return handleApiError(err);
  }
}

const patchUserSchema = z.object({
  userId: z.string().min(1),
  action: z.enum([
    "ACTIVATE",
    "SUSPEND",
    "BLOCK",
    "RESTORE",
    "SOFT_DELETE",
    "CHANGE_ROLE",
    "UPDATE_LIMITS",
  ]),
  roleName: z.string().optional(),
  uploadLimitMb: z.number().int().min(1).max(100).optional(),
  maxUploads: z.number().int().min(0).max(1000).optional(),
  reason: z.string().max(300).optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const admin = await requirePermission(PERMISSION_KEYS.MANAGE_USERS);
    const body = await req.json().catch(() => null);
    const parsed = patchUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid user update." },
        { status: 400 }
      );
    }

    const { userId, action, roleName, uploadLimitMb, maxUploads, reason } = parsed.data;
    const target = await prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });

    if (!target) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    if (target.id === admin.id && ["SUSPEND", "BLOCK", "SOFT_DELETE", "CHANGE_ROLE"].includes(action)) {
      return NextResponse.json(
        { error: "You cannot suspend, block, delete, or demote your own owner account." },
        { status: 400 }
      );
    }

    if (target.role.name === ROLE_NAMES.SUPER_ADMIN && admin.roleName !== ROLE_NAMES.SUPER_ADMIN) {
      return NextResponse.json(
        { error: "Only the Main Owner can modify an Owner account." },
        { status: 403 }
      );
    }

    const ip = getClientIp(req);

    if (action === "ACTIVATE" || action === "RESTORE") {
      await prisma.user.update({
        where: { id: userId },
        data: { status: "ACTIVE", deletedAt: null, failedLoginCount: 0, lockedUntil: null },
      });
      await createNotification({
        userId,
        type: "APPROVAL",
        title: "Account Activated",
        message: "Your account has been activated by the platform administrator.",
        link: "/dashboard",
      });
    } else if (action === "SUSPEND") {
      await prisma.$transaction([
        prisma.user.update({ where: { id: userId }, data: { status: "SUSPENDED" } }),
        prisma.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } }),
      ]);
      await createNotification({
        userId,
        type: "SUSPENSION",
        title: "Account Suspended",
        message: reason || "Your account has been suspended pending review.",
      });
    } else if (action === "BLOCK") {
      await prisma.$transaction([
        prisma.user.update({ where: { id: userId }, data: { status: "BLOCKED" } }),
        prisma.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } }),
      ]);
    } else if (action === "SOFT_DELETE") {
      await prisma.$transaction([
        prisma.user.update({
          where: { id: userId },
          data: { status: "DELETED", deletedAt: new Date() },
        }),
        prisma.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } }),
      ]);
    } else if (action === "CHANGE_ROLE") {
      if (admin.roleName !== ROLE_NAMES.SUPER_ADMIN) {
        return NextResponse.json(
          { error: "Only the Platform Owner can reassign user roles." },
          { status: 403 }
        );
      }
      if (!roleName || roleName === ROLE_NAMES.SUPER_ADMIN) {
        return NextResponse.json(
          { error: "Invalid target role. Additional Super Admins cannot be created through role dropdown." },
          { status: 400 }
        );
      }
      const nextRole = await prisma.role.findUnique({ where: { name: roleName } });
      if (!nextRole) {
        return NextResponse.json({ error: "Target role not found." }, { status: 404 });
      }
      await prisma.user.update({
        where: { id: userId },
        data: { roleId: nextRole.id },
      });
      await createNotification({
        userId,
        type: "PERMISSION",
        title: "Account Role Updated",
        message: `Your platform role was updated to ${nextRole.label}.`,
        link: "/dashboard",
      });
    } else if (action === "UPDATE_LIMITS") {
      await prisma.user.update({
        where: { id: userId },
        data: {
          ...(uploadLimitMb !== undefined ? { uploadLimitMb } : {}),
          ...(maxUploads !== undefined ? { maxUploads } : {}),
        },
      });
    }

    await logAudit({
      actorId: admin.id,
      action: `ADMIN_USER_${action}`,
      entityType: "User",
      entityId: userId,
      severity: ["SUSPEND", "BLOCK", "SOFT_DELETE", "CHANGE_ROLE"].includes(action) ? "WARNING" : "INFO",
      ipAddress: ip,
      details: { targetEmail: target.email, roleName, uploadLimitMb, maxUploads, reason },
    });

    return NextResponse.json({ message: `User action ${action} completed.` });
  } catch (err) {
    return handleApiError(err);
  }
}
