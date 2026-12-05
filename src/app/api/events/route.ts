import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  createNotification,
  getCurrentUser,
  handleApiError,
  logAudit,
  requirePermission,
} from "@/lib/auth";
import { PERMISSION_KEYS, ROLE_NAMES } from "@/lib/permissions";
import { assertSameOrigin, getClientIp, sanitizeText } from "@/lib/security";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category") || "";
    const mine = searchParams.get("mine") === "true";

    let whereClause: Record<string, unknown> = { status: "APPROVED" };
    if (mine) {
      const user = await getCurrentUser();
      if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
      whereClause = { organizerId: user.id };
    }

    const events = await prisma.event.findMany({
      where: {
        ...whereClause,
        ...(category && category !== "ALL" ? { category } : {}),
      },
      include: {
        organizer: { select: { id: true, fullName: true } },
        destination: { select: { id: true, title: true } },
      },
      orderBy: [{ isFeatured: "desc" }, { startDate: "asc" }],
    });

    return NextResponse.json({ events });
  } catch (err) {
    return handleApiError(err);
  }
}

const createEventSchema = z.object({
  title: z.string().min(3).max(150),
  description: z.string().min(15).max(3000),
  category: z.enum(["FESTIVAL", "CULTURAL", "ECO_DRIVE", "WORKSHOP", "MARKET", "ANNOUNCEMENT"]),
  traditionStory: z.string().max(2000).optional(),
  locationName: z.string().min(2).max(120),
  destinationId: z.string().optional().nullable(),
  startDate: z.string(),
  endDate: z.string(),
  imageUrl: z.string().max(350).optional(),
});

export async function POST(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission(PERMISSION_KEYS.PUBLISH_EVENTS);
    const body = await req.json().catch(() => null);
    const parsed = createEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid event details." },
        { status: 400 }
      );
    }

    const settings = await prisma.platformSetting.findUnique({ where: { id: "global" } });
    const autoApprove =
      user.roleName === ROLE_NAMES.SUPER_ADMIN || settings?.moderationMode === "AUTO_PUBLISH";
    const d = parsed.data;

    const event = await prisma.event.create({
      data: {
        title: sanitizeText(d.title),
        description: sanitizeText(d.description),
        category: d.category,
        traditionStory: d.traditionStory ? sanitizeText(d.traditionStory) : null,
        locationName: sanitizeText(d.locationName),
        destinationId: d.destinationId || null,
        startDate: new Date(d.startDate),
        endDate: new Date(d.endDate),
        imageUrl: d.imageUrl || "/images/cultural-festival.jpg",
        organizerId: user.id,
        status: autoApprove ? "APPROVED" : "PENDING",
      },
    });

    if (autoApprove) {
      await prisma.user.update({
        where: { id: user.id },
        data: { contributionScore: { increment: 15 } },
      });
    } else {
      const admins = await prisma.user.findMany({
        where: { role: { name: ROLE_NAMES.SUPER_ADMIN }, status: "ACTIVE" },
        select: { id: true },
      });
      for (const admin of admins) {
        await createNotification({
          userId: admin.id,
          type: "APPROVAL",
          title: "New Event / Announcement",
          message: `${user.fullName} published "${event.title}" pending review.`,
          link: "/admin/destinations",
        });
      }
    }

    await logAudit({
      actorId: user.id,
      action: "EVENT_SUBMITTED",
      entityType: "Event",
      entityId: event.id,
      severity: "INFO",
      ipAddress: getClientIp(req),
    });

    return NextResponse.json(
      {
        event,
        message: autoApprove ? "Event published!" : "Event submitted for moderation review.",
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
