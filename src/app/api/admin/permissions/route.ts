import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createNotification, handleApiError, logAudit, requirePermission } from "@/lib/auth";
import { PERMISSION_KEYS, resolveUserPermissions, ROLE_NAMES } from "@/lib/permissions";
import { assertSameOrigin, getClientIp } from "@/lib/security";

export async function GET(req: NextRequest) {
  try {
    await requirePermission(PERMISSION_KEYS.MANAGE_PERMISSIONS);
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (userId) {
      const effective = await resolveUserPermissions(userId);
      const overrides = await prisma.userPermission.findMany({
        where: { userId },
        include: { permission: true },
      });
      return NextResponse.json({ effective, overrides });
    }

    const [permissions, overrides, users] = await Promise.all([
      prisma.permission.findMany({ orderBy: [{ category: "asc" }, { key: "asc" }] }),
      prisma.userPermission.findMany({
        include: {
          user: { select: { id: true, fullName: true, email: true } },
          permission: true,
        },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.user.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          fullName: true,
          email: true,
          role: { select: { name: true, label: true } },
        },
        orderBy: { fullName: "asc" },
      }),
    ]);

    return NextResponse.json({ permissions, overrides, users });
  } catch (err) {
    return handleApiError(err);
  }
}

const overrideSchema = z.object({
  userId: z.string().min(1),
  permissionId: z.string().min(1),
  effect: z.enum(["GRANT", "DENY", "CLEAR"]),
  reason: z.string().max(250).optional(),
});

export async function POST(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const admin = await requirePermission(PERMISSION_KEYS.MANAGE_PERMISSIONS);
    const body = await req.json().catch(() => null);
    const parsed = overrideSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid permission override payload." }, { status: 400 });
    }

    const { userId, permissionId, effect, reason } = parsed.data;
    const [targetUser, permission] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, include: { role: true } }),
      prisma.permission.findUnique({ where: { id: permissionId } }),
    ]);

    if (!targetUser || !permission) {
      return NextResponse.json({ error: "User or permission not found." }, { status: 404 });
    }

    if (targetUser.role.name === ROLE_NAMES.SUPER_ADMIN && effect === "DENY") {
      return NextResponse.json(
        { error: "Cannot deny permissions for the Platform Owner." },
        { status: 400 }
      );
    }

    if (effect === "CLEAR") {
      await prisma.userPermission.deleteMany({
        where: { userId, permissionId },
      });
    } else {
      await prisma.userPermission.upsert({
        where: { userId_permissionId: { userId, permissionId } },
        update: { effect, reason: reason ?? null, assignedById: admin.id },
        create: {
          userId,
          permissionId,
          effect,
          reason: reason ?? null,
          assignedById: admin.id,
        },
      });
    }

    await createNotification({
      userId,
      type: "PERMISSION",
      title: "Account Permissions Updated",
      message:
        effect === "CLEAR"
          ? `Your custom override for "${permission.label}" was reset to role default.`
          : `Administrator set "${permission.label}" to ${effect} for your account.`,
      link: "/settings",
    });

    await logAudit({
      actorId: admin.id,
      action: `USER_PERMISSION_${effect}`,
      entityType: "UserPermission",
      entityId: `${userId}:${permission.key}`,
      severity: "WARNING",
      ipAddress: getClientIp(req),
      details: { targetEmail: targetUser.email, permissionKey: permission.key, effect, reason },
    });

    const effective = await resolveUserPermissions(userId);
    return NextResponse.json({
      message: "User permission updated and enforced.",
      effective,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
