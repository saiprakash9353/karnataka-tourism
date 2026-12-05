"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Compass,
  Globe,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  TreePine,
  User as UserIcon,
  X,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { LANGUAGE_LABELS, SupportedLang, t } from "@/lib/i18n";

export function Navbar() {
  const { user, unreadNotifications, settings, theme, toggleTheme, lang, setLang, logout } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const navLinks = [
    { href: "/explore", label: t(lang, "navExplore") },
    { href: "/destinations", label: t(lang, "navDestinations") },
    { href: "/businesses", label: t(lang, "navBusinesses") },
    { href: "/guides", label: t(lang, "navGuides") },
    { href: "/events", label: t(lang, "navEvents") },
    { href: "/about", label: t(lang, "navAbout") },
    { href: "/contact", label: t(lang, "navContact") },
  ];

  const handleLogout = async () => {
    await logout();
    router.push("/");
    router.refresh();
  };

  const dashboardHref =
    user?.roleName === "SUPER_ADMIN"
      ? "/admin/dashboard"
      : user?.roleName === "BUSINESS_OWNER"
      ? "/business/dashboard"
      : "/dashboard";

  return (
    <header className="sticky top-0 z-40 w-full">
      {settings?.announcementBanner && (
        <div className="bg-[#1b4332] text-[#f5efe6] text-xs sm:text-sm py-1.5 px-4 text-center font-medium">
          <span>{settings.announcementBanner}</span>
        </div>
      )}
      <nav className="glass-panel border-b border-emerald-900/10 dark:border-slate-700/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1b4332] to-[#0284c7] flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform">
              <TreePine className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <div className="font-bold text-base sm:text-lg tracking-tight text-[#1b4332] dark:text-emerald-300">
                {t(lang, "brandName")}
              </div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 hidden sm:block">
                {t(lang, "brandTagline")}
              </div>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => {
              const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#1b4332] text-white dark:bg-emerald-600"
                      : "text-slate-700 dark:text-slate-200 hover:bg-emerald-900/10 dark:hover:bg-slate-800"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {/* Language Switcher */}
            <div className="hidden sm:flex items-center gap-1 bg-white/70 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1">
              <Globe className="w-3.5 h-3.5 text-[#0284c7]" />
              <select
                aria-label="Language"
                value={lang}
                onChange={(e) => setLang(e.target.value as SupportedLang)}
                className="bg-transparent text-xs font-semibold outline-none cursor-pointer dark:text-slate-100"
              >
                {(Object.keys(LANGUAGE_LABELS) as SupportedLang[]).map((k) => (
                  <option key={k} value={k} className="text-slate-900">
                    {LANGUAGE_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>

            {user ? (
              <>
                <Link
                  href="/notifications"
                  aria-label="Notifications"
                  className="relative p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                  <Bell className="w-4 h-4 text-[#1b4332] dark:text-emerald-300" />
                  {unreadNotifications > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadNotifications > 9 ? "9+" : unreadNotifications}
                    </span>
                  )}
                </Link>

                <Link
                  href={dashboardHref}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1b4332] hover:bg-[#2d6a4f] text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm"
                >
                  {user.roleName === "SUPER_ADMIN" ? (
                    <ShieldCheck className="w-4 h-4" />
                  ) : (
                    <UserIcon className="w-4 h-4" />
                  )}
                  <span className="max-w-[110px] truncate">{user.fullName.split(" ")[0]}</span>
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out"
                  className="hidden sm:inline-flex p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-600 dark:text-slate-300 hover:text-rose-600 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href="/login"
                  className="px-3.5 py-2 rounded-lg text-sm font-semibold text-[#1b4332] dark:text-emerald-300 hover:bg-emerald-900/10 transition-colors"
                >
                  {t(lang, "navLogin")}
                </Link>
                <Link
                  href="/signup"
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#1b4332] hover:bg-[#2d6a4f] text-white shadow-sm transition-colors"
                >
                  {t(lang, "navSignup")}
                </Link>
              </div>
            )}

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-800"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="lg:hidden px-4 pb-4 pt-2 space-y-2 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium hover:bg-emerald-50 dark:hover:bg-slate-800"
              >
                {link.label}
              </Link>
            ))}
            <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <Compass className="w-4 h-4 text-[#0284c7]" />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as SupportedLang)}
                className="bg-transparent text-sm font-medium outline-none"
              >
                {(Object.keys(LANGUAGE_LABELS) as SupportedLang[]).map((k) => (
                  <option key={k} value={k}>
                    {LANGUAGE_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
            {user ? (
              <div className="flex flex-col gap-2 pt-2">
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-2 rounded-lg bg-[#1b4332] text-white text-center text-sm font-semibold"
                >
                  {t(lang, "navDashboard")} ({user.roleLabel})
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    handleLogout();
                  }}
                  className="px-4 py-2 rounded-lg border border-rose-300 text-rose-600 text-sm font-semibold"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#1b4332] text-[#1b4332] dark:text-emerald-300 text-center text-sm font-semibold"
                >
                  {t(lang, "navLogin")}
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-2 rounded-lg bg-[#1b4332] text-white text-center text-sm font-semibold"
                >
                  {t(lang, "navSignup")}
                </Link>
              </div>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
