import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, requirePermission } from "@/lib/auth";
import { PERMISSION_KEYS } from "@/lib/permissions";

export async function GET() {
  try {
    await requirePermission(PERMISSION_KEYS.ACCESS_ANALYTICS);

    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      totalDestinations,
      pendingDestinations,
      totalBusinesses,
      pendingBusinesses,
      totalGuides,
      pendingGuides,
      totalMedia,
      pendingMedia,
      openReports,
      totalReviews,
      totalBookings,
      totalEvents,
      popularDestinations,
      recentRegistrations,
      securityAlerts,
      roleDistribution,
    ] = await Promise.all([
      prisma.user.count({ where: { deletedAt: null } }),
      prisma.user.count({ where: { status: "ACTIVE", deletedAt: null } }),
      prisma.user.count({ where: { status: { in: ["SUSPENDED", "BLOCKED"] }, deletedAt: null } }),
      prisma.destination.count(),
      prisma.destination.count({ where: { status: "PENDING" } }),
      prisma.business.count(),
      prisma.business.count({ where: { status: "PENDING" } }),
      prisma.guide.count(),
      prisma.guide.count({ where: { verificationStatus: "PENDING" } }),
      prisma.media.count(),
      prisma.media.count({ where: { status: "PENDING" } }),
      prisma.report.count({ where: { status: { in: ["OPEN", "INVESTIGATING"] } } }),
      prisma.review.count(),
      prisma.booking.count(),
      prisma.event.count(),
      prisma.destination.findMany({
        orderBy: [{ viewCount: "desc" }, { popularityScore: "desc" }],
        take: 6,
        select: {
          id: true,
          title: true,
          locationName: true,
          category: true,
          viewCount: true,
          popularityScore: true,
          status: true,
          latitude: true,
          longitude: true,
        },
      }),
      prisma.user.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" },
        take: 8,
        select: {
          id: true,
          fullName: true,
          email: true,
          status: true,
          createdAt: true,
          role: { select: { name: true, label: true } },
        },
      }),
      prisma.auditLog.findMany({
        where: { severity: { in: ["WARNING", "CRITICAL"] } },
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { actor: { select: { fullName: true, email: true } } },
      }),
      prisma.role.findMany({
        include: { _count: { select: { users: true } } },
      }),
    ]);

    return NextResponse.json({
      metrics: {
        totalUsers,
        activeUsers,
        suspendedUsers,
        totalDestinations,
        pendingDestinations,
        totalBusinesses,
        pendingBusinesses,
        totalGuides,
        pendingGuides,
        totalMedia,
        pendingMedia,
        openReports,
        totalReviews,
        totalBookings,
        totalEvents,
      },
      popularDestinations,
      recentRegistrations,
      securityAlerts,
      roleDistribution: roleDistribution.map((r) => ({
        name: r.name,
        label: r.label,
        count: r._count.users,
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
