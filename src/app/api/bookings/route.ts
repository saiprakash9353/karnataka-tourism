import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  createNotification,
  handleApiError,
  logAudit,
  requireAuth,
  requirePermission,
} from "@/lib/auth";
import { PERMISSION_KEYS } from "@/lib/permissions";
import { assertSameOrigin, getClientIp, sanitizeText } from "@/lib/security";

export async function GET() {
  try {
    const user = await requireAuth();
    const [myBookings, incomingGuideBookings, incomingBizBookings] = await Promise.all([
      prisma.booking.findMany({
        where: { touristId: user.id },
        include: {
          guide: { include: { user: { select: { fullName: true } } } },
          business: { select: { name: true, locationName: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.booking.findMany({
        where: { guide: { userId: user.id } },
        include: { tourist: { select: { fullName: true, email: true, phone: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.booking.findMany({
        where: { business: { ownerId: user.id } },
        include: {
          tourist: { select: { fullName: true, email: true, phone: true } },
          business: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return NextResponse.json({ myBookings, incomingGuideBookings, incomingBizBookings });
  } catch (err) {
    return handleApiError(err);
  }
}

const createBookingSchema = z.object({
  guideId: z.string().optional(),
  businessId: z.string().optional(),
  bookingDate: z.string(),
  groupSize: z.number().int().min(1).max(30).default(2),
  notes: z.string().max(600).optional(),
  contactPhone: z.string().min(7).max(25),
});

export async function POST(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission(PERMISSION_KEYS.CREATE_BOOKINGS);
    const body = await req.json().catch(() => null);
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success || (!parsed.data.guideId && !parsed.data.businessId)) {
      return NextResponse.json({ error: "Invalid booking request." }, { status: 400 });
    }

    const d = parsed.data;
    const booking = await prisma.booking.create({
      data: {
        touristId: user.id,
        guideId: d.guideId || null,
        businessId: d.businessId || null,
        bookingDate: new Date(d.bookingDate),
        groupSize: d.groupSize,
        notes: d.notes ? sanitizeText(d.notes) : null,
        contactPhone: sanitizeText(d.contactPhone),
        status: "PENDING",
      },
    });

    if (d.guideId) {
      const guide = await prisma.guide.findUnique({ where: { id: d.guideId } });
      if (guide) {
        await createNotification({
          userId: guide.userId,
          type: "BOOKING",
          title: "New Guide Booking Request",
          message: `${user.fullName} requested a guided tour for ${d.groupSize} people.`,
          link: "/dashboard",
        });
      }
    }
    if (d.businessId) {
      const biz = await prisma.business.findUnique({ where: { id: d.businessId } });
      if (biz) {
        await createNotification({
          userId: biz.ownerId,
          type: "BOOKING",
          title: "New Inquiry / Booking",
          message: `${user.fullName} sent a booking inquiry for "${biz.name}".`,
          link: "/business/dashboard",
        });
      }
    }

    await logAudit({
      actorId: user.id,
      action: "BOOKING_CREATED",
      entityType: "Booking",
      entityId: booking.id,
      severity: "INFO",
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ booking, message: "Booking request sent!" }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

const patchBookingSchema = z.object({
  bookingId: z.string().min(1),
  status: z.enum(["CONFIRMED", "DECLINED", "CANCELLED", "COMPLETED"]),
  responseNote: z.string().max(400).optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requireAuth();
    const body = await req.json().catch(() => null);
    const parsed = patchBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid booking status update." }, { status: 400 });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: parsed.data.bookingId },
      include: { guide: true, business: true },
    });
    if (!booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    const isProvider =
      booking.guide?.userId === user.id || booking.business?.ownerId === user.id;
    const isTourist = booking.touristId === user.id;

    if (!isProvider && !isTourist) {
      return NextResponse.json({ error: "Access denied." }, { status: 403 });
    }
    if (isTourist && !isProvider && parsed.data.status !== "CANCELLED") {
      return NextResponse.json({ error: "Tourists can only cancel their own bookings." }, { status: 403 });
    }

    const updated = await prisma.booking.update({
      where: { id: booking.id },
      data: {
        status: parsed.data.status,
        responseNote: parsed.data.responseNote ? sanitizeText(parsed.data.responseNote) : null,
      },
    });

    await createNotification({
      userId: isProvider ? booking.touristId : booking.guide?.userId || booking.business?.ownerId || user.id,
      type: "BOOKING",
      title: `Booking ${parsed.data.status.toLowerCase()}`,
      message: `Booking status updated to ${parsed.data.status}.`,
      link: "/my-trips",
    });

    return NextResponse.json({ booking: updated, message: "Booking updated." });
  } catch (err) {
    return handleApiError(err);
  }
}
