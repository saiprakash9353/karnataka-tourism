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

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const mine = searchParams.get("mine") === "true";
    const language = searchParams.get("language") || "";
    const q = searchParams.get("q")?.trim() || "";

    if (mine) {
      const user = await requirePermission(PERMISSION_KEYS.MANAGE_GUIDES);
      const guide = await prisma.guide.findUnique({
        where: { userId: user.id },
        include: {
          user: { select: { id: true, fullName: true, email: true, profilePictureUrl: true } },
          bookings: {
            include: { tourist: { select: { id: true, fullName: true, email: true, phone: true } } },
            orderBy: { createdAt: "desc" },
          },
          reviews: {
            include: { author: { select: { id: true, fullName: true } } },
            orderBy: { createdAt: "desc" },
          },
        },
      });
      return NextResponse.json({ guide });
    }

    const guides = await prisma.guide.findMany({
      where: {
        verificationStatus: "APPROVED",
        ...(language ? { languages: { contains: language, mode: "insensitive" } } : {}),
        ...(q
          ? {
              OR: [
                { bio: { contains: q, mode: "insensitive" } },
                { expertise: { contains: q, mode: "insensitive" } },
                { locationName: { contains: q, mode: "insensitive" } },
                { user: { fullName: { contains: q, mode: "insensitive" } } },
              ],
            }
          : {}),
      },
      include: {
        user: {
          select: { id: true, fullName: true, profilePictureUrl: true, contributionScore: true },
        },
        reviews: {
          where: { status: "APPROVED" },
          orderBy: { createdAt: "desc" },
          take: 3,
          include: { author: { select: { fullName: true } } },
        },
      },
      orderBy: [{ isVerified: "desc" }, { ratingAvg: "desc" }],
    });

    return NextResponse.json({ guides });
  } catch (err) {
    return handleApiError(err);
  }
}

const upsertGuideSchema = z.object({
  bio: z.string().min(20).max(2000),
  languages: z.array(z.string()).min(1),
  expertise: z.array(z.string()).min(1),
  servicesOffered: z.string().min(5).max(500),
  hourlyRate: z.number().int().min(100).max(25000),
  phone: z.string().min(7).max(25),
  locationName: z.string().min(2).max(120),
  experienceYears: z.number().int().min(0).max(60),
});

export async function POST(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const user = await requirePermission(PERMISSION_KEYS.MANAGE_GUIDES);
    const body = await req.json().catch(() => null);
    const parsed = upsertGuideSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid guide profile." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const guide = await prisma.guide.upsert({
      where: { userId: user.id },
      update: {
        bio: sanitizeText(d.bio),
        languages: JSON.stringify(d.languages),
        expertise: JSON.stringify(d.expertise),
        servicesOffered: sanitizeText(d.servicesOffered),
        hourlyRate: d.hourlyRate,
        phone: sanitizeText(d.phone),
        locationName: sanitizeText(d.locationName),
        experienceYears: d.experienceYears,
      },
      create: {
        userId: user.id,
        bio: sanitizeText(d.bio),
        languages: JSON.stringify(d.languages),
        expertise: JSON.stringify(d.expertise),
        servicesOffered: sanitizeText(d.servicesOffered),
        hourlyRate: d.hourlyRate,
        phone: sanitizeText(d.phone),
        locationName: sanitizeText(d.locationName),
        experienceYears: d.experienceYears,
        verificationStatus: user.roleName === ROLE_NAMES.SUPER_ADMIN ? "APPROVED" : "PENDING",
        isVerified: user.roleName === ROLE_NAMES.SUPER_ADMIN,
      },
    });

    if (!guide.isVerified) {
      const admins = await prisma.user.findMany({
        where: { role: { name: ROLE_NAMES.SUPER_ADMIN }, status: "ACTIVE" },
        select: { id: true },
      });
      for (const admin of admins) {
        await createNotification({
          userId: admin.id,
          type: "APPROVAL",
          title: "Guide Verification Request",
          message: `${user.fullName} submitted a Tourism Guide profile for verification.`,
          link: "/admin/guides",
        });
      }
    }

    await logAudit({
      actorId: user.id,
      action: "GUIDE_PROFILE_SAVED",
      entityType: "Guide",
      entityId: guide.id,
      severity: "INFO",
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({
      guide,
      message: guide.isVerified
        ? "Guide profile updated!"
        : "Guide profile saved and submitted for verification.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
