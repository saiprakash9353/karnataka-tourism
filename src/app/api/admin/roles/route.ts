import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleApiError, logAudit, requirePermission } from "@/lib/auth";
import { PERMISSION_KEYS, ROLE_NAMES } from "@/lib/permissions";
import { assertSameOrigin, getClientIp } from "@/lib/security";

export async function GET() {
  try {
    await requirePermission(PERMISSION_KEYS.MANAGE_PERMISSIONS);

    const [roles, permissions] = await Promise.all([
      prisma.role.findMany({
        orderBy: { name: "asc" },
        include: {
          rolePermissions: {
            include: { permission: true },
          },
          _count: { select: { users: true } },
        },
      }),
      prisma.permission.findMany({ orderBy: [{ category: "asc" }, { key: "asc" }] }),
    ]);

    return NextResponse.json({ roles, permissions });
  } catch (err) {
    return handleApiError(err);
  }
}

const toggleRolePermSchema = z.object({
  roleId: z.string().min(1),
  permissionId: z.string().min(1),
  allowed: z.boolean(),
});

export async function PATCH(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const admin = await requirePermission(PERMISSION_KEYS.MANAGE_PERMISSIONS);
    const body = await req.json().catch(() => null);
    const parsed = toggleRolePermSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid role permission payload." }, { status: 400 });
    }

    const { roleId, permissionId, allowed } = parsed.data;
    const role = await prisma.role.findUnique({ where: { id: roleId } });
    if (!role) {
      return NextResponse.json({ error: "Role not found." }, { status: 404 });
    }
    if (role.name === ROLE_NAMES.SUPER_ADMIN && !allowed) {
      return NextResponse.json(
        { error: "Owner (Super Admin) permissions cannot be revoked." },
        { status: 400 }
      );
    }

    const rp = await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId, permissionId } },
      update: { allowed },
      create: { roleId, permissionId, allowed },
      include: { permission: true },
    });

    await logAudit({
      actorId: admin.id,
      action: "ROLE_PERMISSION_UPDATED",
      entityType: "RolePermission",
      entityId: rp.id,
      severity: "WARNING",
      ipAddress: getClientIp(req),
      details: { roleName: role.name, permissionKey: rp.permission.key, allowed },
    });

    return NextResponse.json({ rolePermission: rp, message: "Role permission updated." });
  } catch (err) {
    return handleApiError(err);
  }
}
