import { prisma } from "@/lib/prisma";

export const ROLE_NAMES = {
  TOURIST: "TOURIST",
  COMMUNITY_MEMBER: "COMMUNITY_MEMBER",
  BUSINESS_OWNER: "BUSINESS_OWNER",
  GUIDE: "GUIDE",
  SUPER_ADMIN: "SUPER_ADMIN",
} as const;

export const PUBLIC_SIGNUP_ROLES = [
  ROLE_NAMES.TOURIST,
  ROLE_NAMES.COMMUNITY_MEMBER,
  ROLE_NAMES.BUSINESS_OWNER,
  ROLE_NAMES.GUIDE,
] as const;

export const PERMISSION_KEYS = {
  VIEW_DESTINATIONS: "view_destinations",
  CREATE_DESTINATIONS: "create_destinations",
  EDIT_DESTINATIONS: "edit_destinations",
  DELETE_DESTINATIONS: "delete_destinations",
  UPLOAD_IMAGES: "upload_images",
  UPLOAD_VIDEOS: "upload_videos",
  PUBLISH_EVENTS: "publish_events",
  PUBLISH_REVIEWS: "publish_reviews",
  MANAGE_BUSINESSES: "manage_businesses",
  MANAGE_GUIDES: "manage_guides",
  MODERATE_REVIEWS: "moderate_reviews",
  MODERATE_CONTENT: "moderate_content",
  MANAGE_USERS: "manage_users",
  MANAGE_PERMISSIONS: "manage_permissions",
  ACCESS_ANALYTICS: "access_analytics",
  MANAGE_SETTINGS: "manage_settings",
  CREATE_BOOKINGS: "create_bookings",
} as const;

export const PERMISSION_DEFINITIONS = [
  { key: PERMISSION_KEYS.VIEW_DESTINATIONS, label: "View Destinations", category: "Destinations", description: "Browse and view destination pages and maps" },
  { key: PERMISSION_KEYS.CREATE_DESTINATIONS, label: "Create Destinations", category: "Destinations", description: "Submit new local attractions and hidden gems" },
  { key: PERMISSION_KEYS.EDIT_DESTINATIONS, label: "Edit Destinations", category: "Destinations", description: "Modify destination information" },
  { key: PERMISSION_KEYS.DELETE_DESTINATIONS, label: "Delete Destinations", category: "Destinations", description: "Delete destinations from the platform" },
  { key: PERMISSION_KEYS.UPLOAD_IMAGES, label: "Upload Images", category: "Media", description: "Upload selected images to galleries and profiles" },
  { key: PERMISSION_KEYS.UPLOAD_VIDEOS, label: "Upload Videos", category: "Media", description: "Upload selected destination or community videos" },
  { key: PERMISSION_KEYS.PUBLISH_EVENTS, label: "Publish Events", category: "Community", description: "Create and publish festivals, cultural events, and announcements" },
  { key: PERMISSION_KEYS.PUBLISH_REVIEWS, label: "Publish Reviews", category: "Community", description: "Post ratings and reviews on destinations, businesses, and guides" },
  { key: PERMISSION_KEYS.CREATE_BOOKINGS, label: "Create Bookings", category: "Bookings", description: "Send booking requests to local guides and homestays" },
  { key: PERMISSION_KEYS.MANAGE_BUSINESSES, label: "Manage Businesses", category: "Business", description: "Register and manage local business profiles, offers, and services" },
  { key: PERMISSION_KEYS.MANAGE_GUIDES, label: "Manage Guides", category: "Guides", description: "Create and manage local tourism guide profile and bookings" },
  { key: PERMISSION_KEYS.MODERATE_REVIEWS, label: "Moderate Reviews", category: "Moderation", description: "Hide, approve, or remove submitted reviews" },
  { key: PERMISSION_KEYS.MODERATE_CONTENT, label: "Moderate Content", category: "Moderation", description: "Approve or reject destinations, businesses, media, and reports" },
  { key: PERMISSION_KEYS.MANAGE_USERS, label: "Manage Users", category: "Administration", description: "View, activate, suspend, block, or update user accounts and roles" },
  { key: PERMISSION_KEYS.MANAGE_PERMISSIONS, label: "Manage Permissions", category: "Administration", description: "Assign role-level and per-user granular permissions" },
  { key: PERMISSION_KEYS.ACCESS_ANALYTICS, label: "Access Analytics", category: "Administration", description: "View platform-wide statistics, engagement, and heatmaps" },
  { key: PERMISSION_KEYS.MANAGE_SETTINGS, label: "Manage Settings", category: "Administration", description: "Configure global platform modules, limits, and rules" },
];

export const DEFAULT_ROLE_PERMISSIONS: Record<string, string[]> = {
  TOURIST: [
    PERMISSION_KEYS.VIEW_DESTINATIONS,
    PERMISSION_KEYS.UPLOAD_IMAGES,
    PERMISSION_KEYS.PUBLISH_REVIEWS,
    PERMISSION_KEYS.CREATE_BOOKINGS,
  ],
  COMMUNITY_MEMBER: [
    PERMISSION_KEYS.VIEW_DESTINATIONS,
    PERMISSION_KEYS.CREATE_DESTINATIONS,
    PERMISSION_KEYS.UPLOAD_IMAGES,
    PERMISSION_KEYS.UPLOAD_VIDEOS,
    PERMISSION_KEYS.PUBLISH_EVENTS,
    PERMISSION_KEYS.PUBLISH_REVIEWS,
    PERMISSION_KEYS.CREATE_BOOKINGS,
  ],
  BUSINESS_OWNER: [
    PERMISSION_KEYS.VIEW_DESTINATIONS,
    PERMISSION_KEYS.UPLOAD_IMAGES,
    PERMISSION_KEYS.UPLOAD_VIDEOS,
    PERMISSION_KEYS.MANAGE_BUSINESSES,
    PERMISSION_KEYS.PUBLISH_EVENTS,
    PERMISSION_KEYS.PUBLISH_REVIEWS,
    PERMISSION_KEYS.CREATE_BOOKINGS,
  ],
  GUIDE: [
    PERMISSION_KEYS.VIEW_DESTINATIONS,
    PERMISSION_KEYS.CREATE_DESTINATIONS,
    PERMISSION_KEYS.UPLOAD_IMAGES,
    PERMISSION_KEYS.MANAGE_GUIDES,
    PERMISSION_KEYS.PUBLISH_REVIEWS,
    PERMISSION_KEYS.CREATE_BOOKINGS,
  ],
  SUPER_ADMIN: Object.values(PERMISSION_KEYS),
};

export async function resolveUserPermissions(userId: string): Promise<{
  permissions: string[];
  roleName: string;
  deniedByPlatform: string[];
}> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      role: {
        include: {
          rolePermissions: {
            where: { allowed: true },
            include: { permission: true },
          },
        },
      },
      userPermissions: {
        include: { permission: true },
      },
    },
  });

  if (!user) {
    return { permissions: [], roleName: "GUEST", deniedByPlatform: [] };
  }

  const settings = await prisma.platformSetting.findUnique({
    where: { id: "global" },
  });

  if (user.role.name === ROLE_NAMES.SUPER_ADMIN) {
    return {
      permissions: Object.values(PERMISSION_KEYS),
      roleName: ROLE_NAMES.SUPER_ADMIN,
      deniedByPlatform: [],
    };
  }

  const permSet = new Set<string>(
    user.role.rolePermissions.map((rp) => rp.permission.key)
  );

  for (const override of user.userPermissions) {
    if (override.effect === "GRANT") {
      permSet.add(override.permission.key);
    } else if (override.effect === "DENY") {
      permSet.delete(override.permission.key);
    }
  }

  const deniedByPlatform: string[] = [];
  if (settings) {
    if (!settings.allowImageUploads) {
      permSet.delete(PERMISSION_KEYS.UPLOAD_IMAGES);
      deniedByPlatform.push(PERMISSION_KEYS.UPLOAD_IMAGES);
    }
    if (!settings.allowVideoUploads) {
      permSet.delete(PERMISSION_KEYS.UPLOAD_VIDEOS);
      deniedByPlatform.push(PERMISSION_KEYS.UPLOAD_VIDEOS);
    }
    if (!settings.allowReviewPublishing) {
      permSet.delete(PERMISSION_KEYS.PUBLISH_REVIEWS);
      deniedByPlatform.push(PERMISSION_KEYS.PUBLISH_REVIEWS);
    }
    if (!settings.allowDestinationSubmissions) {
      permSet.delete(PERMISSION_KEYS.CREATE_DESTINATIONS);
      deniedByPlatform.push(PERMISSION_KEYS.CREATE_DESTINATIONS);
    }
    if (!settings.allowBusinessRegistrations) {
      permSet.delete(PERMISSION_KEYS.MANAGE_BUSINESSES);
      deniedByPlatform.push(PERMISSION_KEYS.MANAGE_BUSINESSES);
    }
    if (!settings.allowEventPublishing) {
      permSet.delete(PERMISSION_KEYS.PUBLISH_EVENTS);
      deniedByPlatform.push(PERMISSION_KEYS.PUBLISH_EVENTS);
    }
  }

  return {
    permissions: Array.from(permSet),
    roleName: user.role.name,
    deniedByPlatform,
  };
}
