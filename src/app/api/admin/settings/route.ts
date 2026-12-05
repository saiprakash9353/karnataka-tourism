import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleApiError, logAudit, requirePermission } from "@/lib/auth";
import { PERMISSION_KEYS } from "@/lib/permissions";
import { assertSameOrigin, getClientIp } from "@/lib/security";

const updateSettingsSchema = z.object({
  platformName: z.string().min(2).max(100).optional(),
  allowRegistration: z.boolean().optional(),
  requireEmailVerification: z.boolean().optional(),
  allowImageUploads: z.boolean().optional(),
  allowVideoUploads: z.boolean().optional(),
  allowReviewPublishing: z.boolean().optional(),
  allowDestinationSubmissions: z.boolean().optional(),
  allowBusinessRegistrations: z.boolean().optional(),
  allowEventPublishing: z.boolean().optional(),
  maxImageSizeMb: z.number().int().min(1).max(25).optional(),
  maxVideoSizeMb: z.number().int().min(5).max(150).optional(),
  defaultUserMaxUploads: z.number().int().min(1).max(500).optional(),
  moderationMode: z.enum(["PRE_APPROVE", "AUTO_PUBLISH"]).optional(),
  announcementBanner: z.string().max(400).nullable().optional(),
  categoriesJson: z.string().optional(),
  emergencyContactsJson: z.string().optional(),
});

export async function GET() {
  try {
    await requirePermission(PERMISSION_KEYS.MANAGE_SETTINGS);
    const settings = await prisma.platformSetting.findUnique({
      where: { id: "global" },
    });
    return NextResponse.json({ settings });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const admin = await requirePermission(PERMISSION_KEYS.MANAGE_SETTINGS);
    const body = await req.json().catch(() => null);
    const parsed = updateSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings payload." },
        { status: 400 }
      );
    }

    const updated = await prisma.platformSetting.update({
      where: { id: "global" },
      data: parsed.data,
    });

    await logAudit({
      actorId: admin.id,
      action: "PLATFORM_SETTINGS_UPDATED",
      entityType: "PlatformSetting",
      entityId: "global",
      severity: "WARNING",
      ipAddress: getClientIp(req),
      details: parsed.data,
    });

    return NextResponse.json({ settings: updated, message: "Platform settings saved." });
  } catch (err) {
    return handleApiError(err);
  }
}
