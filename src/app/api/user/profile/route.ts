import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleApiError, logAudit, requireAuth } from "@/lib/auth";
import { assertSameOrigin, getClientIp, sanitizeText } from "@/lib/security";

export async function GET() {
  try {
    const user = await requireAuth();
    const mediaUploads = await prisma.media.findMany({
      where: { uploaderId: user.id },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ user, mediaUploads });
  } catch (err) {
    return handleApiError(err);
  }
}

const profilePatchSchema = z.object({
  fullName: z.string().min(2).max(100).optional(),
  phone: z.string().min(7).max(25).optional(),
  bio: z.string().max(600).nullable().optional(),
  preferredLanguage: z.enum(["en", "kn", "hi"]).optional(),
  mediaConsent: z.enum(["ASK", "ALLOWED", "DENIED"]).optional(),
  profilePictureUrl: z.string().max(350).nullable().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requireAuth();
    const body = await req.json().catch(() => null);
    const parsed = profilePatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid profile update." }, { status: 400 });
    }

    const d = parsed.data;
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(d.fullName ? { fullName: sanitizeText(d.fullName) } : {}),
        ...(d.phone ? { phone: sanitizeText(d.phone) } : {}),
        ...(d.bio !== undefined ? { bio: d.bio ? sanitizeText(d.bio) : null } : {}),
        ...(d.preferredLanguage ? { preferredLanguage: d.preferredLanguage } : {}),
        ...(d.mediaConsent ? { mediaConsent: d.mediaConsent } : {}),
        ...(d.profilePictureUrl !== undefined ? { profilePictureUrl: d.profilePictureUrl } : {}),
      },
      select: {
        id: true,
        fullName: true,
        phone: true,
        bio: true,
        preferredLanguage: true,
        mediaConsent: true,
        profilePictureUrl: true,
      },
    });

    await logAudit({
      actorId: user.id,
      action: "PROFILE_UPDATED",
      entityType: "User",
      entityId: user.id,
      severity: "INFO",
      ipAddress: getClientIp(req),
      details: { mediaConsentChanged: d.mediaConsent },
    });

    return NextResponse.json({ profile: updated, message: "Profile & settings saved." });
  } catch (err) {
    return handleApiError(err);
  }
}
