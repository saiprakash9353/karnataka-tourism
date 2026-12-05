import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  createNotification,
  handleApiError,
  logAudit,
  requireAuth,
} from "@/lib/auth";
import { ROLE_NAMES } from "@/lib/permissions";
import { assertSameOrigin, getClientIp, sanitizeText } from "@/lib/security";

export async function GET() {
  try {
    const user = await requireAuth();
    const reports = await prisma.report.findMany({
      where: { reporterId: user.id },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ reports });
  } catch (err) {
    return handleApiError(err);
  }
}

const reportSchema = z.object({
  targetType: z.enum([
    "DESTINATION",
    "BUSINESS",
    "REVIEW",
    "MEDIA",
    "USER",
    "GUIDE",
    "EVENT",
    "FEEDBACK",
  ]),
  targetId: z.string().min(1).max(120),
  reason: z.string().min(3).max(120),
  details: z.string().min(5).max(1500),
});

export async function POST(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requireAuth();
    const body = await req.json().catch(() => null);
    const parsed = reportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid report." },
        { status: 400 }
      );
    }

    const report = await prisma.report.create({
      data: {
        reporterId: user.id,
        targetType: parsed.data.targetType,
        targetId: sanitizeText(parsed.data.targetId),
        reason: sanitizeText(parsed.data.reason),
        details: sanitizeText(parsed.data.details),
        status: "OPEN",
      },
    });

    const admins = await prisma.user.findMany({
      where: { role: { name: ROLE_NAMES.SUPER_ADMIN }, status: "ACTIVE" },
      select: { id: true },
    });
    for (const admin of admins) {
      await createNotification({
        userId: admin.id,
        type: "ANNOUNCEMENT",
        title: `New ${parsed.data.targetType} Report`,
        message: `${user.fullName} reported: ${parsed.data.reason}`,
        link: "/admin/reports",
      });
    }

    await logAudit({
      actorId: user.id,
      action: "REPORT_SUBMITTED",
      entityType: parsed.data.targetType,
      entityId: parsed.data.targetId,
      severity: "WARNING",
      ipAddress: getClientIp(req),
      details: { reason: parsed.data.reason },
    });

    return NextResponse.json(
      { report, message: "Submitted to the moderation team. Thank you!" },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
