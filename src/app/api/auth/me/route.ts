import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  const settings = await prisma.platformSetting.findUnique({
    where: { id: "global" },
    select: {
      platformName: true,
      ownerInitialized: true,
      allowRegistration: true,
      allowImageUploads: true,
      allowVideoUploads: true,
      allowReviewPublishing: true,
      allowDestinationSubmissions: true,
      allowBusinessRegistrations: true,
      allowEventPublishing: true,
      maxImageSizeMb: true,
      maxVideoSizeMb: true,
      announcementBanner: true,
      emergencyContactsJson: true,
    },
  });

  if (!user) {
    return NextResponse.json({ user: null, unreadNotifications: 0, settings });
  }

  const unreadNotifications = await prisma.notification.count({
    where: { userId: user.id, isRead: false },
  });

  return NextResponse.json({ user, unreadNotifications, settings });
}
