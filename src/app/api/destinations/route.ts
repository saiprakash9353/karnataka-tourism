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
import { buildGoogleMapsUrl, haversineKm } from "@/lib/karnataka";

const BUDGET_RANK: Record<string, number> = {
  BUDGET: 1,
  MODERATE: 2,
  PREMIUM: 3,
};

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim() || "";
    const category = searchParams.get("category") || "";
    const district = searchParams.get("district")?.trim() || "";
    const taluk = searchParams.get("taluk")?.trim() || "";
    const location = searchParams.get("location")?.trim() || "";
    const season = searchParams.get("season")?.trim() || "";
    const budget = searchParams.get("budget") || "";
    const tripType = searchParams.get("tripType") || "";
    const sort = searchParams.get("sort") || "popular";
    const hiddenGem = searchParams.get("hiddenGem") === "true";
    const ecoOnly = searchParams.get("eco") === "true";
    const featured = searchParams.get("featured") === "true";
    const familyFriendly = searchParams.get("familyFriendly") === "true";
    const adventureOnly = searchParams.get("adventure") === "true";
    const nearLatRaw = searchParams.get("nearLat");
    const nearLngRaw = searchParams.get("nearLng");
    const radiusKmRaw = searchParams.get("radiusKm");
    const mine = searchParams.get("mine") === "true";

    let whereClause: Record<string, unknown> = { status: "APPROVED" };

    if (mine) {
      const user = await getCurrentUser();
      if (!user) {
        return NextResponse.json({ error: "Sign in required." }, { status: 401 });
      }
      whereClause = { submittedById: user.id };
    }

    const [rawDestinations, districtGroup] = await Promise.all([
      prisma.destination.findMany({
        where: {
          ...whereClause,
          ...(category && category !== "ALL" ? { category } : {}),
          ...(district ? { district: { equals: district, mode: "insensitive" } } : {}),
          ...(taluk ? { taluk: { contains: taluk, mode: "insensitive" } } : {}),
          ...(budget && budget !== "ALL" ? { budgetTier: budget } : {}),
          ...(tripType && tripType !== "ALL" ? { tripType } : {}),
          ...(season && season !== "ALL"
            ? { bestTimeToVisit: { contains: season, mode: "insensitive" } }
            : {}),
          ...(hiddenGem ? { isHiddenGem: true } : {}),
          ...(ecoOnly ? { isEcoCertified: true } : {}),
          ...(featured ? { isFeatured: true } : {}),
          ...(familyFriendly ? { isFamilyFriendly: true } : {}),
          ...(adventureOnly ? { isAdventure: true } : {}),
          ...(location
            ? {
                OR: [
                  { locationName: { contains: location, mode: "insensitive" } },
                  { district: { contains: location, mode: "insensitive" } },
                  { taluk: { contains: location, mode: "insensitive" } },
                  { state: { contains: location, mode: "insensitive" } },
                ],
              }
            : {}),
          ...(q
            ? {
                OR: [
                  { title: { contains: q, mode: "insensitive" } },
                  { subtitle: { contains: q, mode: "insensitive" } },
                  { description: { contains: q, mode: "insensitive" } },
                  { locationName: { contains: q, mode: "insensitive" } },
                  { district: { contains: q, mode: "insensitive" } },
                  { taluk: { contains: q, mode: "insensitive" } },
                  { localFoodRecommendations: { contains: q, mode: "insensitive" } },
                ],
              }
            : {}),
        },
        include: {
          images: {
            where: { status: { in: ["APPROVED", "PENDING"] } },
            orderBy: { isPrimary: "desc" },
            take: 3,
          },
          reviews: {
            where: { status: "APPROVED" },
            select: { rating: true },
          },
          _count: { select: { reviews: true, favourites: true } },
        },
        orderBy: [{ isFeatured: "desc" }, { popularityScore: "desc" }, { createdAt: "desc" }],
      }),
      prisma.destination.groupBy({
        by: ["district"],
        where: { status: "APPROVED" },
        _count: true,
      }),
    ]);

    const nearLat = nearLatRaw ? Number(nearLatRaw) : null;
    const nearLng = nearLngRaw ? Number(nearLngRaw) : null;
    const radiusKm = radiusKmRaw ? Number(radiusKmRaw) : null;
    const hasCoords =
      nearLat !== null && !Number.isNaN(nearLat) && nearLng !== null && !Number.isNaN(nearLng);

    // Enrich with genuine review average (null when unrated) and optional Haversine distance
    let enriched = rawDestinations.map((d) => {
      const genuineCount = d.reviews.length;
      const ratingAvg =
        genuineCount > 0
          ? Math.round((d.reviews.reduce((sum, r) => sum + r.rating, 0) / genuineCount) * 10) / 10
          : null;
      const distanceKm = hasCoords
        ? haversineKm(nearLat!, nearLng!, d.latitude, d.longitude)
        : null;
      const { reviews: _rev, ...rest } = d;
      return {
        ...rest,
        ratingAvg,
        genuineReviewCount: genuineCount,
        distanceKm,
      };
    });

    if (hasCoords && radiusKm && !Number.isNaN(radiusKm)) {
      enriched = enriched.filter((d) => d.distanceKm !== null && d.distanceKm <= radiusKm);
    }

    // Apply requested sorting
    if (sort === "rating") {
      enriched.sort((a, b) => {
        if (a.ratingAvg === null && b.ratingAvg === null) return b.popularityScore - a.popularityScore;
        if (a.ratingAvg === null) return 1;
        if (b.ratingAvg === null) return -1;
        if (b.ratingAvg !== a.ratingAvg) return b.ratingAvg - a.ratingAvg;
        return b.genuineReviewCount - a.genuineReviewCount;
      });
    } else if (sort === "verified") {
      enriched.sort(
        (a, b) => new Date(b.lastVerifiedAt).getTime() - new Date(a.lastVerifiedAt).getTime()
      );
    } else if (sort === "nearest") {
      const refLat = hasCoords ? nearLat! : 12.9716; // Bengaluru fallback reference if no coords supplied
      const refLng = hasCoords ? nearLng! : 77.5946;
      enriched = enriched.map((d) => ({
        ...d,
        distanceKm: d.distanceKm ?? haversineKm(refLat, refLng, d.latitude, d.longitude),
      }));
      enriched.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    } else if (sort === "budget") {
      enriched.sort(
        (a, b) =>
          (BUDGET_RANK[a.budgetTier] ?? 2) - (BUDGET_RANK[b.budgetTier] ?? 2) ||
          b.popularityScore - a.popularityScore
      );
    }

    const districtCounts: Record<string, number> = {};
    for (const row of districtGroup) {
      districtCounts[row.district] = row._count;
    }

    return NextResponse.json({ destinations: enriched, districtCounts });
  } catch (err) {
    return handleApiError(err);
  }
}

const createDestSchema = z.object({
  title: z.string().min(3).max(120),
  subtitle: z.string().min(5).max(180),
  description: z.string().min(20).max(4000),
  historicalImportance: z.string().max(1500).default(""),
  category: z.string().min(2).max(40),
  locationName: z.string().min(2).max(120),
  taluk: z.string().min(2).max(80).default("Headquarters"),
  district: z.string().min(2).max(80),
  state: z.string().min(2).max(80).default("Karnataka"),
  address: z.string().max(250).default(""),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  bestTimeToVisit: z.string().min(2).max(120),
  recommendedDuration: z.string().max(80).default("2-3 Hours"),
  tripType: z.enum(["ONE_DAY", "TWO_DAY", "WEEKEND"]).default("ONE_DAY"),
  budgetTier: z.enum(["BUDGET", "MODERATE", "PREMIUM"]).default("BUDGET"),
  entryFee: z.string().max(120).default("Verify locally"),
  openingHours: z.string().max(120).default("Verify locally"),
  nearbyAttractions: z.string().max(400).default(""),
  accommodationOptions: z.string().max(400).default(""),
  localFoodRecommendations: z.string().max(400).default(""),
  transportationInfo: z.string().max(400).default(""),
  safetyInstructions: z.string().max(400).default(""),
  accessibilityInfo: z.string().max(400).default("Standard local access"),
  emergencyInfo: z.string().max(400).default("Dial 112 for Emergency, 108 for Ambulance"),
  officialSourceName: z.string().max(150).default("Community Verified"),
  officialSourceUrl: z.string().max(300).default("https://karnatakatourism.org"),
  ecoRating: z.number().int().min(1).max(5).default(4),
  isHiddenGem: z.boolean().default(false),
  isEcoCertified: z.boolean().default(false),
  isFamilyFriendly: z.boolean().default(true),
  isAdventure: z.boolean().default(false),
  imageUrl: z.string().max(400).optional(),
});

export async function POST(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const user = await requirePermission(PERMISSION_KEYS.CREATE_DESTINATIONS);
    const body = await req.json().catch(() => null);
    const parsed = createDestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid destination submission." },
        { status: 400 }
      );
    }

    const settings = await prisma.platformSetting.findUnique({ where: { id: "global" } });
    const autoApprove =
      user.roleName === ROLE_NAMES.SUPER_ADMIN || settings?.moderationMode === "AUTO_PUBLISH";

    const data = parsed.data;
    const destination = await prisma.destination.create({
      data: {
        slug: slugify(data.title),
        title: sanitizeText(data.title),
        subtitle: sanitizeText(data.subtitle),
        description: sanitizeText(data.description),
        historicalImportance: sanitizeText(data.historicalImportance),
        category: data.category,
        locationName: sanitizeText(data.locationName),
        taluk: sanitizeText(data.taluk),
        district: sanitizeText(data.district),
        state: sanitizeText(data.state),
        address: sanitizeText(data.address || `${data.locationName}, ${data.district}, ${data.state}`),
        latitude: data.latitude,
        longitude: data.longitude,
        bestTimeToVisit: sanitizeText(data.bestTimeToVisit),
        recommendedDuration: sanitizeText(data.recommendedDuration),
        tripType: data.tripType,
        budgetTier: data.budgetTier,
        entryFee: sanitizeText(data.entryFee),
        openingHours: sanitizeText(data.openingHours),
        nearbyAttractions: sanitizeText(data.nearbyAttractions),
        accommodationOptions: sanitizeText(data.accommodationOptions),
        localFoodRecommendations: sanitizeText(data.localFoodRecommendations),
        transportationInfo: sanitizeText(data.transportationInfo),
        safetyInstructions: sanitizeText(data.safetyInstructions),
        accessibilityInfo: sanitizeText(data.accessibilityInfo),
        emergencyInfo: sanitizeText(data.emergencyInfo),
        officialSourceName: sanitizeText(data.officialSourceName),
        officialSourceUrl: data.officialSourceUrl,
        googleMapsUrl: buildGoogleMapsUrl(data.latitude, data.longitude),
        lastVerifiedAt: new Date(),
        ecoRating: data.ecoRating,
        isHiddenGem: data.isHiddenGem || data.category === "HIDDEN_GEM",
        isEcoCertified: data.isEcoCertified,
        isFamilyFriendly: data.isFamilyFriendly,
        isAdventure: data.isAdventure || data.category === "ADVENTURE",
        status: autoApprove ? "APPROVED" : "PENDING",
        submittedById: user.id,
        approvedById: autoApprove ? user.id : null,
        images: data.imageUrl
          ? {
              create: {
                url: data.imageUrl,
                caption: sanitizeText(data.title),
                mediaType: "IMAGE",
                isPrimary: true,
                status: autoApprove ? "APPROVED" : "PENDING",
                uploadedById: user.id,
              },
            }
          : undefined,
      },
      include: { images: true },
    });

    if (autoApprove) {
      await prisma.user.update({
        where: { id: user.id },
        data: { contributionScore: { increment: 25 } },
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
          title: "New Destination Submission",
          message: `${user.fullName} submitted "${destination.title}" (${destination.district}) for moderation review.`,
          link: "/admin/destinations",
        });
      }
    }

    await logAudit({
      actorId: user.id,
      action: "DESTINATION_SUBMITTED",
      entityType: "Destination",
      entityId: destination.id,
      severity: "INFO",
      ipAddress: getClientIp(req),
      details: { status: destination.status, title: destination.title, district: destination.district },
    });

    return NextResponse.json(
      {
        destination,
        message: autoApprove
          ? "Destination published!"
          : "Destination submitted for community moderation review.",
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
