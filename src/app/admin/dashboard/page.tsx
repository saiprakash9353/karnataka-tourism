"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Briefcase,
  FileWarning,
  Image as ImageIcon,
  MapPin,
  UserCheck,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";

interface StatsData {
  metrics: {
    totalUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    totalDestinations: number;
    pendingDestinations: number;
    totalBusinesses: number;
    pendingBusinesses: number;
    totalGuides: number;
    pendingGuides: number;
    totalMedia: number;
    pendingMedia: number;
    openReports: number;
    totalReviews: number;
    totalBookings: number;
    totalEvents: number;
  };
  recentRegistrations: {
    id: string;
    fullName: string;
    email: string;
    status: string;
    createdAt: string;
    role: { label: string };
  }[];
  securityAlerts: {
    id: string;
    action: string;
    severity: string;
    ipAddress: string | null;
    createdAt: string;
    actor: { fullName: string; email: string } | null;
  }[];
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminShell
      title="Platform Overview & Governance"
      subtitle="Real-time metrics, pending moderation queues, and security alerts."
    >
      {loading || !data ? (
        <div className="p-8 text-sm text-slate-500">Loading platform telemetry...</div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="card-elevated rounded-2xl p-4 space-y-1">
              <Users className="w-5 h-5 text-[#0284c7]" />
              <div className="text-2xl font-extrabold">{data.metrics.totalUsers}</div>
              <div className="text-xs text-slate-500">
                Users ({data.metrics.activeUsers} active)
              </div>
            </div>
            <div className="card-elevated rounded-2xl p-4 space-y-1">
              <MapPin className="w-5 h-5 text-[#2d6a4f]" />
              <div className="text-2xl font-extrabold">{data.metrics.totalDestinations}</div>
              <div className="text-xs text-slate-500">
                Destinations ({data.metrics.pendingDestinations} pending)
              </div>
            </div>
            <div className="card-elevated rounded-2xl p-4 space-y-1">
              <Briefcase className="w-5 h-5 text-amber-500" />
              <div className="text-2xl font-extrabold">{data.metrics.totalBusinesses}</div>
              <div className="text-xs text-slate-500">
                Businesses ({data.metrics.pendingBusinesses} pending)
              </div>
            </div>
            <div className="card-elevated rounded-2xl p-4 space-y-1">
              <FileWarning className="w-5 h-5 text-rose-500" />
              <div className="text-2xl font-extrabold">{data.metrics.openReports}</div>
              <div className="text-xs text-slate-500">Open Reports & Feedback</div>
            </div>
          </div>

          {/* Pending Approvals Action Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              href="/admin/guides"
              className="card-elevated rounded-2xl p-4 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <UserCheck className="w-5 h-5 text-[#0284c7]" />
                <div>
                  <div className="font-bold text-sm">Guide Verifications</div>
                  <div className="text-xs text-slate-500">{data.metrics.pendingGuides} pending</div>
                </div>
              </div>
              <span className="text-xs font-bold text-[#0284c7]">Review →</span>
            </Link>

            <Link
              href="/admin/media"
              className="card-elevated rounded-2xl p-4 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <ImageIcon className="w-5 h-5 text-[#2d6a4f]" />
                <div>
                  <div className="font-bold text-sm">Media Uploads</div>
                  <div className="text-xs text-slate-500">{data.metrics.pendingMedia} pending</div>
                </div>
              </div>
              <span className="text-xs font-bold text-[#2d6a4f]">Review →</span>
            </Link>

            <Link
              href="/admin/reports"
              className="card-elevated rounded-2xl p-4 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-500" />
                <div>
                  <div className="font-bold text-sm">Moderation Reports</div>
                  <div className="text-xs text-slate-500">{data.metrics.openReports} open</div>
                </div>
              </div>
              <span className="text-xs font-bold text-rose-600">Inspect →</span>
            </Link>
          </div>

          {/* Recent Registrations & Security Alerts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card-elevated rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-base">Recent Registrations</h2>
                <Link href="/admin/users" className="text-xs text-[#0284c7] font-semibold">
                  Manage Users →
                </Link>
              </div>
              <div className="space-y-2">
                {data.recentRegistrations.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between text-xs border-b border-slate-100 dark:border-slate-800 pb-2"
                  >
                    <div>
                      <div className="font-bold">{u.fullName}</div>
                      <div className="text-slate-500">
                        {u.email} • {u.role.label}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold">
                      {u.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card-elevated rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-base flex items-center gap-1.5 text-rose-600">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Security & Warning Alerts</span>
                </h2>
                <Link href="/admin/audit-logs" className="text-xs text-[#0284c7] font-semibold">
                  Full Audit Logs →
                </Link>
              </div>
              {data.securityAlerts.length === 0 ? (
                <p className="text-xs text-slate-500">No security alerts recorded.</p>
              ) : (
                <div className="space-y-2">
                  {data.securityAlerts.map((log) => (
                    <div
                      key={log.id}
                      className="text-xs border-b border-slate-100 dark:border-slate-800 pb-2 space-y-0.5"
                    >
                      <div className="flex justify-between font-bold">
                        <span>{log.action}</span>
                        <span className="text-rose-600">{log.severity}</span>
                      </div>
                      <div className="text-slate-500">
                        {log.actor?.email || "Anonymous"} • IP: {log.ipAddress || "local"} •{" "}
                        {new Date(log.createdAt).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
