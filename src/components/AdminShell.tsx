"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  Briefcase,
  FileWarning,
  Image as ImageIcon,
  KeyRound,
  MapPin,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  Lock,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";

const ADMIN_LINKS = [
  { href: "/admin/dashboard", label: "Overview", icon: Activity },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/roles", label: "Roles Matrix", icon: KeyRound },
  { href: "/admin/permissions", label: "User Permissions", icon: Lock },
  { href: "/admin/destinations", label: "Destinations & Events", icon: MapPin },
  { href: "/admin/businesses", label: "Businesses", icon: Briefcase },
  { href: "/admin/guides", label: "Guides", icon: UserCheck },
  { href: "/admin/media", label: "Media Moderation", icon: ImageIcon },
  { href: "/admin/reports", label: "Reports & Reviews", icon: FileWarning },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/settings", label: "Platform Settings", icon: Settings },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: ShieldCheck },
];

export function AdminShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const { user, loadingAuth } = useApp();
  const pathname = usePathname();

  if (loadingAuth) {
    return <div className="max-w-7xl mx-auto p-10">Verifying Owner session...</div>;
  }

  if (!user || user.roleName !== "SUPER_ADMIN") {
    return (
      <div className="max-w-lg mx-auto p-12 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold text-rose-700">Owner Authorization Required</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          This Control Centre is strictly restricted to the verified Platform Owner.
        </p>
        <Link
          href="/admin/login"
          className="inline-block px-6 py-3 rounded-xl bg-[#111827] text-white font-semibold text-sm"
        >
          Go to Owner Login (/admin/login)
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-3 space-y-2">
          <div className="rounded-2xl bg-[#111827] text-white p-4 space-y-1">
            <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase">
              <ShieldCheck className="w-4 h-4" />
              <span>Owner Control Centre</span>
            </div>
            <div className="font-bold text-sm truncate">{user.fullName}</div>
            <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
          </div>

          <nav className="card-elevated rounded-2xl p-2 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1">
            {ADMIN_LINKS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#1b4332] text-white"
                      : "text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-800"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        <div className="lg:col-span-9 space-y-6">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1b4332] dark:text-emerald-300">
              {title}
            </h1>
            {subtitle && <p className="text-xs sm:text-sm text-slate-500 mt-1">{subtitle}</p>}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
