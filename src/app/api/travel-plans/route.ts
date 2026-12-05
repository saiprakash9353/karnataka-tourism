import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleApiError, requireAuth } from "@/lib/auth";
import { assertSameOrigin, sanitizeText } from "@/lib/security";

export async function GET() {
  try {
    const user = await requireAuth();
    const plans = await prisma.travelPlan.findMany({
      where: { userId: user.id },
      orderBy: { startDate: "asc" },
    });
    return NextResponse.json({ plans });
  } catch (err) {
    return handleApiError(err);
  }
}

const planSchema = z.object({
  title: z.string().min(2).max(120),
  description: z.string().max(600).optional(),
  startDate: z.string(),
  endDate: z.string(),
  budgetEstimate: z.number().int().min(0).max(1000000).default(0),
  items: z
    .array(
      z.object({
        day: z.number().int().min(1),
        place: z.string().min(1),
        activity: z.string().min(1),
        time: z.string().optional(),
      })
    )
    .default([]),
});

export async function POST(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requireAuth();
    const body = await req.json().catch(() => null);
    const parsed = planSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid travel plan data." }, { status: 400 });
    }

    const d = parsed.data;
    const plan = await prisma.travelPlan.create({
      data: {
        userId: user.id,
        title: sanitizeText(d.title),
        description: d.description ? sanitizeText(d.description) : null,
        startDate: new Date(d.startDate),
        endDate: new Date(d.endDate),
        budgetEstimate: d.budgetEstimate,
        itemsJson: JSON.stringify(d.items),
      },
    });
    return NextResponse.json({ plan, message: "Travel plan created!" }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requireAuth();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Plan id required." }, { status: 400 });

    const existing = await prisma.travelPlan.findUnique({ where: { id } });
    if (!existing || existing.userId !== user.id) {
      return NextResponse.json({ error: "Travel plan not found." }, { status: 404 });
    }
    await prisma.travelPlan.delete({ where: { id } });
    return NextResponse.json({ message: "Travel plan deleted." });
  } catch (err) {
    return handleApiError(err);
  }
}
