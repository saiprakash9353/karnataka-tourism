import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleApiError, requireAuth } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";

export async function GET() {
  try {
    const user = await requireAuth();
    const favourites = await prisma.favourite.findMany({
      where: { userId: user.id },
      include: {
        destination: {
          include: {
            images: { take: 1, orderBy: { isPrimary: "desc" } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ favourites });
  } catch (err) {
    return handleApiError(err);
  }
}

const toggleSchema = z.object({ destinationId: z.string().min(1) });

export async function POST(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requireAuth();
    const body = await req.json().catch(() => null);
    const parsed = toggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "destinationId required." }, { status: 400 });
    }

    const existing = await prisma.favourite.findUnique({
      where: {
        userId_destinationId: { userId: user.id, destinationId: parsed.data.destinationId },
      },
    });

    if (existing) {
      await prisma.favourite.delete({ where: { id: existing.id } });
      return NextResponse.json({ saved: false, message: "Removed from favourites." });
    }

    await prisma.favourite.create({
      data: { userId: user.id, destinationId: parsed.data.destinationId },
    });
    return NextResponse.json({ saved: true, message: "Saved to favourites!" });
  } catch (err) {
    return handleApiError(err);
  }
}
