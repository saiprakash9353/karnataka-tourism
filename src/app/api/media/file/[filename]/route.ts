import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ROLE_NAMES } from "@/lib/permissions";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await params;
    // Prevent path traversal
    if (!/^[a-f0-9-]+\.(jpg|png|webp|mp4|webm|pdf)$/i.test(filename)) {
      return NextResponse.json({ error: "Invalid filename." }, { status: 400 });
    }

    const media = await prisma.media.findUnique({ where: { filename } });
    if (!media || media.status === "REMOVED") {
      return NextResponse.json({ error: "Media not found." }, { status: 404 });
    }

    if (media.status === "REJECTED") {
      const user = await getCurrentUser();
      if (!user || (user.id !== media.uploaderId && user.roleName !== ROLE_NAMES.SUPER_ADMIN)) {
        return NextResponse.json({ error: "Media unavailable." }, { status: 403 });
      }
    }

    const filePath = path.resolve(process.cwd(), "storage", "uploads", filename);
    const bytes = await fs.readFile(filePath);

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": media.mimeType,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }
}
