import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, requirePermission } from "@/lib/auth";
import { PERMISSION_KEYS } from "@/lib/permissions";

export async function GET(req: NextRequest) {
  try {
    await requirePermission(PERMISSION_KEYS.ACCESS_ANALYTICS);
    const { searchParams } = new URL(req.url);
    const severity = searchParams.get("severity") || "";
    const action = searchParams.get("action") || "";

    const logs = await prisma.auditLog.findMany({
      where: {
        ...(severity ? { severity: severity as "INFO" | "WARNING" | "CRITICAL" } : {}),
        ...(action ? { action: { contains: action, mode: "insensitive" } } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        actor: { select: { id: true, fullName: true, email: true } },
      },
    });

    return NextResponse.json({ logs });
  } catch (err) {
    return handleApiError(err);
  }
}
