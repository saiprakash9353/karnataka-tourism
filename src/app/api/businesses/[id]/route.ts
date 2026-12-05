import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleApiError, logAudit, requirePermission } from "@/lib/auth";
import { PERMISSION_KEYS, ROLE_NAMES } from "@/lib/permissions";
import { assertSameOrigin, getClientIp, sanitizeText } from "@/lib/security";

const updateBizSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  description: z.string().min(10).max(3000).optional(),
  phone: z.string().min(7).max(25).optional(),
  openingHours: z.string().max(120).optional(),
  offersText: z.string().max(300).nullable().optional(),
  servicesOffered: z.array(z.string()).optional(),
  marketplaceItems: z
    .array(z.object({ name: z.string(), price: z.string(), description: z.string() }))
    .optional(),
  coverImageUrl: z.string().max(350).optional(),
  galleryUrls: z.array(z.string()).optional(),
  newDocument: z
    .object({
      title: z.string().min(2).max(150),
      documentType: z.string().min(2).max(60),
      fileUrl: z.string().min(2).max(350),
    })
    .optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const user = await requirePermission(PERMISSION_KEYS.MANAGE_BUSINESSES);
    const { id } = await params;

    const existing = await prisma.business.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Business not found." }, { status: 404 });
    }

    // Strict ownership enforcement: Business owners can ONLY edit their own businesses
    if (existing.ownerId !== user.id && user.roleName !== ROLE_NAMES.SUPER_ADMIN) {
      await logAudit({
        actorId: user.id,
        action: "BUSINESS_UNAUTHORIZED_EDIT_ATTEMPT",
        entityType: "Business",
        entityId: id,
        severity: "CRITICAL",
        ipAddress: getClientIp(req),
      });
      return NextResponse.json(
        { error: "Access denied. You can only manage your own business." },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = updateBizSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid business update data." }, { status: 400 });
    }

    const d = parsed.data;
    const updated = await prisma.business.update({
      where: { id },
      data: {
        ...(d.name ? { name: sanitizeText(d.name) } : {}),
        ...(d.description ? { description: sanitizeText(d.description) } : {}),
        ...(d.phone ? { phone: sanitizeText(d.phone) } : {}),
        ...(d.openingHours ? { openingHours: sanitizeText(d.openingHours) } : {}),
        ...(d.offersText !== undefined
          ? { offersText: d.offersText ? sanitizeText(d.offersText) : null }
          : {}),
        ...(d.servicesOffered ? { servicesOffered: JSON.stringify(d.servicesOffered) } : {}),
        ...(d.marketplaceItems ? { marketplaceItems: JSON.stringify(d.marketplaceItems) } : {}),
        ...(d.coverImageUrl ? { coverImageUrl: d.coverImageUrl } : {}),
        ...(d.galleryUrls ? { galleryUrls: JSON.stringify(d.galleryUrls) } : {}),
        ...(d.newDocument
          ? {
              documents: {
                create: {
                  title: sanitizeText(d.newDocument.title),
                  documentType: sanitizeText(d.newDocument.documentType),
                  fileUrl: d.newDocument.fileUrl,
                  status: "PENDING",
                },
              },
            }
          : {}),
      },
      include: { documents: true },
    });

    await logAudit({
      actorId: user.id,
      action: "BUSINESS_UPDATED",
      entityType: "Business",
      entityId: id,
      severity: "INFO",
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ business: updated, message: "Business profile updated." });
  } catch (err) {
    return handleApiError(err);
  }
}
