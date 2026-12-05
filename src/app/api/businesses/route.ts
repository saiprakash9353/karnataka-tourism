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
import { assertSameOrigin, getClientIp, sanitizeText, slugify } from "@/lib/security";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const mine = searchParams.get("mine") === "true";
    const category = searchParams.get("category") || "";
    const q = searchParams.get("q")?.trim() || "";

    if (mine) {
      const user = await requirePermission(PERMISSION_KEYS.MANAGE_BUSINESSES);
      const businesses = await prisma.business.findMany({
        where: { ownerId: user.id },
        include: {
          documents: true,
          reviews: {
            include: { author: { select: { id: true, fullName: true } } },
            orderBy: { createdAt: "desc" },
          },
          bookings: {
            include: { tourist: { select: { id: true, fullName: true, email: true } } },
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json({ businesses });
    }

    const businesses = await prisma.business.findMany({
      where: {
        status: "APPROVED",
        ...(category && category !== "ALL" ? { category } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { description: { contains: q, mode: "insensitive" } },
                { locationName: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        owner: { select: { id: true, fullName: true } },
        _count: { select: { reviews: true } },
      },
      orderBy: [{ isVerified: "desc" }, { viewCount: "desc" }],
    });

    return NextResponse.json({ businesses });
  } catch (err) {
    return handleApiError(err);
  }
}

const createBizSchema = z.object({
  name: z.string().min(2).max(120),
  category: z.enum([
    "HOMESTAY",
    "RESTAURANT",
    "LOCAL_SHOP",
    "ARTISAN",
    "ECO_LODGE",
    "MARKETPLACE",
  ]),
  description: z.string().min(15).max(3000),
  locationName: z.string().min(2).max(120),
  address: z.string().min(5).max(250),
  latitude: z.number().min(-90).max(90).default(12.4244),
  longitude: z.number().min(-180).max(180).default(75.7382),
  phone: z.string().min(7).max(25),
  email: z.string().email().optional().or(z.literal("")),
  website: z.string().max(200).optional().or(z.literal("")),
  openingHours: z.string().max(120).default("08:00 AM - 09:00 PM"),
  servicesOffered: z.array(z.string()).default([]),
  marketplaceItems: z
    .array(
      z.object({
        name: z.string(),
        price: z.string(),
        description: z.string(),
      })
    )
    .default([]),
  offersText: z.string().max(300).optional(),
  coverImageUrl: z.string().max(350).optional(),
  documentTitle: z.string().max(150).optional(),
  documentUrl: z.string().max(350).optional(),
});

export async function POST(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const user = await requirePermission(PERMISSION_KEYS.MANAGE_BUSINESSES);
    const body = await req.json().catch(() => null);
    const parsed = createBizSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid business registration." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const settings = await prisma.platformSetting.findUnique({ where: { id: "global" } });
    const autoApprove =
      user.roleName === ROLE_NAMES.SUPER_ADMIN || settings?.moderationMode === "AUTO_PUBLISH";

    const business = await prisma.business.create({
      data: {
        ownerId: user.id,
        name: sanitizeText(d.name),
        slug: slugify(d.name),
        category: d.category,
        description: sanitizeText(d.description),
        locationName: sanitizeText(d.locationName),
        address: sanitizeText(d.address),
        latitude: d.latitude,
        longitude: d.longitude,
        phone: sanitizeText(d.phone),
        email: d.email || null,
        website: d.website || null,
        openingHours: sanitizeText(d.openingHours),
        servicesOffered: JSON.stringify(d.servicesOffered),
        marketplaceItems: JSON.stringify(d.marketplaceItems),
        offersText: d.offersText ? sanitizeText(d.offersText) : null,
        coverImageUrl: d.coverImageUrl || "/images/eco-homestay.jpg",
        status: autoApprove ? "APPROVED" : "PENDING",
        isVerified: autoApprove,
        documents:
          d.documentUrl && d.documentTitle
            ? {
                create: {
                  title: sanitizeText(d.documentTitle),
                  documentType: "BUSINESS_LICENSE",
                  fileUrl: d.documentUrl,
                  status: autoApprove ? "APPROVED" : "PENDING",
                },
              }
            : undefined,
      },
      include: { documents: true },
    });

    if (!autoApprove) {
      const admins = await prisma.user.findMany({
        where: { role: { name: ROLE_NAMES.SUPER_ADMIN }, status: "ACTIVE" },
        select: { id: true },
      });
      for (const admin of admins) {
        await createNotification({
          userId: admin.id,
          type: "APPROVAL",
          title: "New Business Registration",
          message: `${user.fullName} registered "${business.name}" for verification.`,
          link: "/admin/businesses",
        });
      }
    }

    await logAudit({
      actorId: user.id,
      action: "BUSINESS_REGISTERED",
      entityType: "Business",
      entityId: business.id,
      severity: "INFO",
      ipAddress: getClientIp(req),
      details: { name: business.name, category: business.category },
    });

    return NextResponse.json(
      {
        business,
        message: autoApprove
          ? "Business registered and published!"
          : "Business registered! Verification documents sent to admin for approval.",
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
