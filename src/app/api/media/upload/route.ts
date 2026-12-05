import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import {
  createNotification,
  handleApiError,
  logAudit,
  requireAuth,
} from "@/lib/auth";
import { PERMISSION_KEYS, ROLE_NAMES } from "@/lib/permissions";
import {
  assertSameOrigin,
  extensionForMime,
  getClientIp,
  sanitizeText,
  validateFileMagicBytes,
} from "@/lib/security";

const ALLOWED_IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_VIDEO_MIMES = ["video/mp4", "video/webm"];
const ALLOWED_DOC_MIMES = ["application/pdf", ...ALLOWED_IMAGE_MIMES];

export async function POST(req: NextRequest) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const user = await requireAuth();
    const formData = await req.formData();

    // Enforce explicit device-access permission rule
    const consentGranted = formData.get("consentGranted");
    if (consentGranted !== "true") {
      return NextResponse.json(
        {
          error:
            "Explicit user permission is required before uploading any selected file from your device.",
        },
        { status: 403 }
      );
    }

    if (user.mediaConsent === "DENIED") {
      return NextResponse.json(
        {
          error:
            "You have revoked device media upload permission in your Settings. Re-enable permission to upload.",
        },
        { status: 403 }
      );
    }

    const file = formData.get("file");
    const contextRaw = String(formData.get("context") || "COMMUNITY").toUpperCase();
    const titleRaw = String(formData.get("title") || "");
    const entityIdRaw = formData.get("entityId") ? String(formData.get("entityId")) : null;

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please select a file to upload." }, { status: 400 });
    }

    const validContexts = ["PROFILE", "DESTINATION", "BUSINESS", "COMMUNITY", "EVENT"];
    const context = validContexts.includes(contextRaw)
      ? (contextRaw as "PROFILE" | "DESTINATION" | "BUSINESS" | "COMMUNITY" | "EVENT")
      : "COMMUNITY";

    const isVideo = ALLOWED_VIDEO_MIMES.includes(file.type);
    const isImage = ALLOWED_IMAGE_MIMES.includes(file.type);
    const isDoc = context === "BUSINESS" && ALLOWED_DOC_MIMES.includes(file.type);

    if (!isImage && !isVideo && !isDoc) {
      return NextResponse.json(
        { error: "Unsupported file type. Allowed: JPEG, PNG, WebP, MP4, WebM, or PDF (for business docs)." },
        { status: 400 }
      );
    }

    // Backend permission enforcement
    if (isVideo && user.roleName !== ROLE_NAMES.SUPER_ADMIN && !user.permissions.includes(PERMISSION_KEYS.UPLOAD_VIDEOS)) {
      return NextResponse.json(
        { error: "Permission denied: video uploads are disabled for your account." },
        { status: 403 }
      );
    }
    if (!isVideo && user.roleName !== ROLE_NAMES.SUPER_ADMIN && !user.permissions.includes(PERMISSION_KEYS.UPLOAD_IMAGES)) {
      return NextResponse.json(
        { error: "Permission denied: image uploads are disabled for your account." },
        { status: 403 }
      );
    }

    const settings = await prisma.platformSetting.findUnique({ where: { id: "global" } });

    const existingUploadCount = await prisma.media.count({
      where: { uploaderId: user.id, status: { not: "REMOVED" } },
    });
    if (user.roleName !== ROLE_NAMES.SUPER_ADMIN && existingUploadCount >= user.maxUploads) {
      return NextResponse.json(
        { error: `Upload quota reached (${user.maxUploads} files max). Contact administrator.` },
        { status: 403 }
      );
    }

    const maxBytes = isVideo
      ? (settings?.maxVideoSizeMb ?? 25) * 1024 * 1024
      : Math.min(user.uploadLimitMb, settings?.maxImageSizeMb ?? 10) * 1024 * 1024;

    if (file.size > maxBytes || file.size === 0) {
      return NextResponse.json(
        { error: `File size must be under ${Math.round(maxBytes / (1024 * 1024))} MB.` },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (!validateFileMagicBytes(buffer, file.type)) {
      await logAudit({
        actorId: user.id,
        action: "SUSPICIOUS_FILE_SIGNATURE_REJECTED",
        entityType: "Media",
        severity: "CRITICAL",
        ipAddress: getClientIp(req),
        details: { declaredMime: file.type, originalName: file.name },
      });
      return NextResponse.json(
        { error: "File content failed binary security validation." },
        { status: 400 }
      );
    }

    const ext = extensionForMime(file.type);
    const filename = `${crypto.randomUUID()}${ext}`;
    const uploadDir = path.resolve(process.cwd(), "storage", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(path.join(uploadDir, filename), buffer);

    const autoApprove =
      user.roleName === ROLE_NAMES.SUPER_ADMIN ||
      context === "PROFILE" ||
      settings?.moderationMode === "AUTO_PUBLISH";

    const url = `/api/media/file/${filename}`;
    const media = await prisma.media.create({
      data: {
        uploaderId: user.id,
        filename,
        originalName: sanitizeText(file.name).slice(0, 140),
        mimeType: file.type,
        sizeBytes: file.size,
        mediaType: isVideo ? "VIDEO" : "IMAGE",
        context,
        entityId: entityIdRaw,
        title: titleRaw ? sanitizeText(titleRaw) : sanitizeText(file.name),
        url,
        status: autoApprove ? "APPROVED" : "PENDING",
      },
    });

    if (context === "PROFILE" && isImage) {
      await prisma.user.update({
        where: { id: user.id },
        data: { profilePictureUrl: url },
      });
    }

    if (!autoApprove) {
      const admins = await prisma.user.findMany({
        where: { role: { name: ROLE_NAMES.SUPER_ADMIN }, status: "ACTIVE" },
        select: { id: true },
      });
      for (const admin of admins) {
        await createNotification({
          userId: admin.id,
          type: "APPROVAL",
          title: "New Media Upload Pending Review",
          message: `${user.fullName} uploaded "${media.originalName}" (${context}).`,
          link: "/admin/media",
        });
      }
    }

    await logAudit({
      actorId: user.id,
      action: "MEDIA_UPLOADED",
      entityType: "Media",
      entityId: media.id,
      severity: "INFO",
      ipAddress: getClientIp(req),
      details: { context, mimeType: file.type, sizeBytes: file.size },
    });

    return NextResponse.json(
      {
        media,
        url,
        message: autoApprove
          ? "Selected file uploaded securely!"
          : "Selected file uploaded and queued for moderation.",
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
