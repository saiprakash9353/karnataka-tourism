import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, logAudit, revokeCurrentSession } from "@/lib/auth";
import { getClientIp } from "@/lib/security";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  await revokeCurrentSession();
  if (user) {
    await logAudit({
      actorId: user.id,
      action: "USER_LOGOUT",
      entityType: "Session",
      severity: "INFO",
      ipAddress: getClientIp(req),
    });
  }
  return NextResponse.json({ message: "Logged out successfully." });
}
