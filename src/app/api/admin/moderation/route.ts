import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createNotification, handleApiError, logAudit, requirePermission } from "@/lib/auth";
import { PERMISSION_KEYS } from "@/lib/permissions";
import { assertSameOrigin, getClientIp } from "@/lib/security";

export async function GET() {
  try {
    await requirePermission(PERMISSION_KEYS.MODERATE_CONTENT);

    const [destinations, businesses, guides, media, reviews, events, reports] = await Promise.all([
      prisma.destination.findMany({
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
        include: {
          submittedBy: { select: { id: true, fullName: true, email: true } },
          images: { take: 2 },
        },
      }),
      prisma.business.findMany({
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
        include: {
          owner: { select: { id: true, fullName: true, email: true } },
          documents: true,
        },
      }),
      prisma.guide.findMany({
        orderBy: [{ verificationStatus: "asc" }, { createdAt: "desc" }],
        include: {
          user: { select: { id: true, fullName: true, email: true, phone: true } },
        },
      }),
      prisma.media.findMany({
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
        include: {
          uploader: { select: { id: true, fullName: true, email: true } },
        },
      }),
      prisma.review.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
        include: {
          author: { select: { id: true, fullName: true, email: true } },
          destination: { select: { title: true } },
          business: { select: { name: true } },
        },
      }),
      prisma.event.findMany({
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
        include: {
          organizer: { select: { id: true, fullName: true, email: true } },
        },
      }),
      prisma.report.findMany({
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
        include: {
          reporter: { select: { id: true, fullName: true, email: true } },
        },
      }),
    ]);

    return NextResponse.json({
      destinations,
      businesses,
      guides,
      media,
      reviews,
      events,
      reports,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

const moderateSchema = z.object({
  entityType: z.enum([
    "DESTINATION",
    "BUSINESS",
    "BUSINESS_DOC",
    "GUIDE",
    "MEDIA",
    "REVIEW",
    "EVENT",
    "REPORT",
  ]),
  entityId: z.string().min(1),
  decision: z.enum(["APPROVE", "REJECT", "REMOVE", "FEATURE", "UNFEATURE", "VERIFY", "RESOLVE", "DISMISS"]),
  note: z.string().max(400).optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const admin = await requirePermission(PERMISSION_KEYS.MODERATE_CONTENT);
    const body = await req.json().catch(() => null);
    const parsed = moderateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid moderation action." }, { status: 400 });
    }

    const { entityType, entityId, decision, note } = parsed.data;
    const ip = getClientIp(req);

    if (entityType === "DESTINATION") {
      if (decision === "FEATURE" || decision === "UNFEATURE") {
        await prisma.destination.update({
          where: { id: entityId },
          data: { isFeatured: decision === "FEATURE" },
        });
      } else {
        const nextStatus = decision === "APPROVE" ? "APPROVED" : decision === "REMOVE" ? "REMOVED" : "REJECTED";
        const dest = await prisma.destination.update({
          where: { id: entityId },
          data: { status: nextStatus, moderationNote: note ?? null, approvedById: admin.id },
        });
        if (nextStatus === "APPROVED") {
          await prisma.user.update({
            where: { id: dest.submittedById },
            data: { contributionScore: { increment: 25 } },
          });
        }
        await createNotification({
          userId: dest.submittedById,
          type: "APPROVAL",
          title: `Destination ${nextStatus.toLowerCase()}`,
          message: `"${dest.title}" was marked ${nextStatus.toLowerCase()} by moderation.${note ? ` Note: ${note}` : ""}`,
          link: nextStatus === "APPROVED" ? `/destination/${dest.id}` : "/my-submissions",
        });
      }
    } else if (entityType === "BUSINESS") {
      const nextStatus = decision === "APPROVE" || decision === "VERIFY" ? "APPROVED" : decision === "REMOVE" ? "REMOVED" : "REJECTED";
      const biz = await prisma.business.update({
        where: { id: entityId },
        data: {
          status: nextStatus,
          isVerified: decision === "VERIFY" || decision === "APPROVE" ? true : false,
          moderationNote: note ?? null,
        },
      });
      await createNotification({
        userId: biz.ownerId,
        type: "APPROVAL",
        title: `Business ${nextStatus.toLowerCase()}`,
        message: `"${biz.name}" is now ${nextStatus.toLowerCase()}${biz.isVerified ? " with a Verified Badge" : ""}.`,
        link: "/business/dashboard",
      });
    } else if (entityType === "BUSINESS_DOC") {
      await prisma.businessDocument.update({
        where: { id: entityId },
        data: {
          status: decision === "APPROVE" || decision === "VERIFY" ? "APPROVED" : "REJECTED",
          reviewNotes: note ?? null,
        },
      });
    } else if (entityType === "GUIDE") {
      const approved = decision === "APPROVE" || decision === "VERIFY";
      const guide = await prisma.guide.update({
        where: { id: entityId },
        data: {
          verificationStatus: approved ? "APPROVED" : "REJECTED",
          isVerified: approved,
        },
      });
      await createNotification({
        userId: guide.userId,
        type: "APPROVAL",
        title: approved ? "Guide Profile Verified!" : "Guide Verification Update",
        message: approved
          ? "Your tourism guide profile is now live with a Verified Badge."
          : `Guide verification update: ${note || "Please review your details."}`,
        link: "/guides",
      });
    } else if (entityType === "MEDIA") {
      const nextStatus = decision === "APPROVE" ? "APPROVED" : decision === "REMOVE" ? "REMOVED" : "REJECTED";
      const m = await prisma.media.update({
        where: { id: entityId },
        data: { status: nextStatus, moderationNote: note ?? null },
      });
      await createNotification({
        userId: m.uploaderId,
        type: "APPROVAL",
        title: `Media ${nextStatus.toLowerCase()}`,
        message: `Your uploaded media "${m.originalName}" was ${nextStatus.toLowerCase()}.`,
        link: "/my-submissions",
      });
    } else if (entityType === "REVIEW") {
      const nextStatus = decision === "APPROVE" ? "APPROVED" : "REMOVED";
      await prisma.review.update({
        where: { id: entityId },
        data: { status: nextStatus },
      });
    } else if (entityType === "EVENT") {
      const nextStatus = decision === "APPROVE" ? "APPROVED" : "REJECTED";
      const ev = await prisma.event.update({
        where: { id: entityId },
        data: { status: nextStatus },
      });
      await createNotification({
        userId: ev.organizerId,
        type: "APPROVAL",
        title: `Event ${nextStatus.toLowerCase()}`,
        message: `Event "${ev.title}" was ${nextStatus.toLowerCase()}.`,
        link: "/events",
      });
    } else if (entityType === "REPORT") {
      const nextStatus = decision === "DISMISS" ? "DISMISSED" : "RESOLVED";
      const rep = await prisma.report.update({
        where: { id: entityId },
        data: {
          status: nextStatus,
          resolutionNote: note ?? null,
          resolvedById: admin.id,
        },
      });
      await createNotification({
        userId: rep.reporterId,
        type: "ANNOUNCEMENT",
        title: `Report ${nextStatus.toLowerCase()}`,
        message: `Your report (${rep.reason}) was reviewed and marked ${nextStatus.toLowerCase()}.`,
        link: "/notifications",
      });
    }

    await logAudit({
      actorId: admin.id,
      action: `MODERATION_${entityType}_${decision}`,
      entityType,
      entityId,
      severity: decision === "REMOVE" ? "WARNING" : "INFO",
      ipAddress: ip,
      details: { note },
    });

    return NextResponse.json({ message: `${entityType} updated (${decision}).` });
  } catch (err) {
    return handleApiError(err);
  }
}
