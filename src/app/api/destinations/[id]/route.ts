import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, handleApiError, logAudit, requirePermission } from "@/lib/auth";
import { PERMISSION_KEYS, ROLE_NAMES } from "@/lib/permissions";
import { assertSameOrigin, getClientIp } from "@/lib/security";
import { haversineKm } from "@/lib/karnataka";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getCurrentUser();

    const destination = await prisma.destination.findFirst({
      where: {
        OR: [{ id }, { slug: id }],
      },
      include: {
        submittedBy: { select: { id: true, fullName: true, contributionScore: true } },
        images: {
          where: { status: { in: ["APPROVED", "PENDING"] } },
          orderBy: { isPrimary: "desc" },
        },
        reviews: {
          where: { status: "APPROVED" },
          orderBy: { createdAt: "desc" },
          include: {
            author: { select: { id: true, fullName: true, profilePictureUrl: true } },
          },
        },
        events: {
          where: { status: "APPROVED" },
          orderBy: { startDate: "asc" },
          take: 4,
        },
        _count: { select: { favourites: true } },
      },
    });

    if (!destination) {
      return NextResponse.json({ error: "Destination not found." }, { status: 404 });
    }

    if (
      destination.status !== "APPROVED" &&
      user?.id !== destination.submittedById &&
      user?.roleName !== ROLE_NAMES.SUPER_ADMIN
    ) {
      return NextResponse.json({ error: "Destination is pending moderation." }, { status: 403 });
    }

    await prisma.destination.update({
      where: { id: destination.id },
      data: { viewCount: { increment: 1 } },
    });

    const [otherApproved, nearbyBusinesses, nearbyGuides, isFavourited] = await Promise.all([
      prisma.destination.findMany({
        where: { status: "APPROVED", id: { not: destination.id } },
        select: {
          id: true,
          title: true,
          district: true,
          category: true,
          latitude: true,
          longitude: true,
          images: { take: 1, select: { url: true } },
        },
      }),
      prisma.business.findMany({
        where: { status: "APPROVED" },
        take: 4,
        orderBy: { isVerified: "desc" },
      }),
      prisma.guide.findMany({
        where: { verificationStatus: "APPROVED" },
        include: { user: { select: { id: true, fullName: true, profilePictureUrl: true } } },
        take: 3,
      }),
      user
        ? prisma.favourite.findUnique({
            where: {
              userId_destinationId: { userId: user.id, destinationId: destination.id },
            },
          })
        : null,
    ]);

    const nearbyDestinations = otherApproved
      .map((other) => ({
        ...other,
        distanceKm: haversineKm(
          destination.latitude,
          destination.longitude,
          other.latitude,
          other.longitude
        ),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 4);

    const ratingAvg =
      destination.reviews.length > 0
        ? Math.round(
            (destination.reviews.reduce((s, r) => s + r.rating, 0) / destination.reviews.length) *
              10
          ) / 10
        : null;

    return NextResponse.json({
      destination: { ...destination, ratingAvg },
      nearbyDestinations,
      nearbyBusinesses,
      nearbyGuides,
      isFavourited: Boolean(isFavourited),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission(PERMISSION_KEYS.DELETE_DESTINATIONS);
    const { id } = await params;

    await prisma.destination.delete({ where: { id } });
    await logAudit({
      actorId: user.id,
      action: "DESTINATION_DELETED",
      entityType: "Destination",
      entityId: id,
      severity: "WARNING",
      ipAddress: getClientIp(req),
    });
    return NextResponse.json({ message: "Destination deleted." });
  } catch (err) {
    return handleApiError(err);
  }
}
