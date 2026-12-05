import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  createNotification,
  handleApiError,
  logAudit,
  requirePermission,
} from "@/lib/auth";
import { PERMISSION_KEYS, ROLE_NAMES } from "@/lib/permissions";
import { assertSameOrigin, getClientIp, sanitizeText } from "@/lib/security";

const createReviewSchema = z.object({
  destinationId: z.string().optional(),
  businessId: z.string().optional(),
  guideId: z.string().optional(),
  rating: z.number().int().min(1).max(5),
  title: z.string().min(3).max(120),
  comment: z.string().min(5).max(1500),
});

export async function POST(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission(PERMISSION_KEYS.PUBLISH_REVIEWS);
    const body = await req.json().catch(() => null);
    const parsed = createReviewSchema.safeParse(body);
    if (
      !parsed.success ||
      (!parsed.data.destinationId && !parsed.data.businessId && !parsed.data.guideId)
    ) {
      return NextResponse.json({ error: "Invalid review submission." }, { status: 400 });
    }

    const d = parsed.data;
    const review = await prisma.review.create({
      data: {
        authorId: user.id,
        destinationId: d.destinationId || null,
        businessId: d.businessId || null,
        guideId: d.guideId || null,
        rating: d.rating,
        title: sanitizeText(d.title),
        comment: sanitizeText(d.comment),
        status: "APPROVED",
      },
      include: {
        author: { select: { id: true, fullName: true, profilePictureUrl: true } },
      },
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { contributionScore: { increment: 5 } },
    });

    if (d.guideId) {
      const agg = await prisma.review.aggregate({
        where: { guideId: d.guideId, status: "APPROVED" },
        _avg: { rating: true },
        _count: true,
      });
      const guide = await prisma.guide.update({
        where: { id: d.guideId },
        data: {
          ratingAvg: Number((agg._avg.rating ?? d.rating).toFixed(2)),
          totalReviews: agg._count,
        },
      });
      await createNotification({
        userId: guide.userId,
        type: "REVIEW",
        title: "New Guide Review",
        message: `${user.fullName} rated your guiding service ${d.rating}/5.`,
        link: "/guides",
      });
    }

    if (d.businessId) {
      const biz = await prisma.business.findUnique({ where: { id: d.businessId } });
      if (biz) {
        await createNotification({
          userId: biz.ownerId,
          type: "REVIEW",
          title: `New ${d.rating}★ Review on ${biz.name}`,
          message: `${user.fullName} wrote: "${d.title}"`,
          link: "/business/reviews",
        });
      }
    }

    await logAudit({
      actorId: user.id,
      action: "REVIEW_PUBLISHED",
      entityType: "Review",
      entityId: review.id,
      severity: "INFO",
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ review, message: "Review published!" }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

const replySchema = z.object({
  reviewId: z.string().min(1),
  ownerReply: z.string().min(2).max(1000),
});

export async function PATCH(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission(PERMISSION_KEYS.MANAGE_BUSINESSES);
    const body = await req.json().catch(() => null);
    const parsed = replySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid reply." }, { status: 400 });
    }

    const review = await prisma.review.findUnique({
      where: { id: parsed.data.reviewId },
      include: { business: true },
    });

    if (!review || !review.business) {
      return NextResponse.json({ error: "Business review not found." }, { status: 404 });
    }

    if (review.business.ownerId !== user.id && user.roleName !== ROLE_NAMES.SUPER_ADMIN) {
      return NextResponse.json(
        { error: "You can only respond to reviews for your own business." },
        { status: 403 }
      );
    }

    const updated = await prisma.review.update({
      where: { id: review.id },
      data: {
        ownerReply: sanitizeText(parsed.data.ownerReply),
        ownerRepliedAt: new Date(),
      },
    });

    return NextResponse.json({ review: updated, message: "Response posted." });
  } catch (err) {
    return handleApiError(err);
  }
}
