"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Bookmark,
  Briefcase,
  Calendar,
  Compass,
  MapPin,
  PlusCircle,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { ContributionTierBadge, VerifiedBadge } from "@/components/Badges";

interface GuideProfile {
  id: string;
  bio: string;
  languages: string;
  expertise: string;
  servicesOffered: string;
  hourlyRate: number;
  phone: string;
  locationName: string;
  experienceYears: number;
  isVerified: boolean;
  verificationStatus: string;
  bookings: {
    id: string;
    bookingDate: string;
    groupSize: number;
    status: string;
    notes: string | null;
    tourist: { fullName: string; phone: string };
  }[];
}

export default function UserDashboardPage() {
  const { user, loadingAuth, unreadNotifications, hasPerm } = useApp();
  const [recommendations, setRecommendations] = useState<
    { id: string; title: string; locationName: string; category: string; images: { url: string }[] }[]
  >([]);
  const [guideData, setGuideData] = useState<GuideProfile | null>(null);
  const [guideForm, setGuideForm] = useState({
    bio: "",
    languages: "English, Kannada",
    expertise: "Eco-Trails, Heritage Walks",
    servicesOffered: "",
    hourlyRate: 500,
    phone: "",
    locationName: "",
    experienceYears: 3,
  });
  const [guideMsg, setGuideMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/destinations?featured=true")
      .then((r) => r.json())
      .then((d) => setRecommendations((d.destinations || []).slice(0, 3)))
      .catch(() => {});
  }, []);

  const loadGuide = async () => {
    const res = await fetch("/api/guides?mine=true");
    if (res.ok) {
      const data = await res.json();
      if (data.guide) {
        setGuideData(data.guide);
        setGuideForm({
          bio: data.guide.bio,
          languages: JSON.parse(data.guide.languages || "[]").join(", "),
          expertise: JSON.parse(data.guide.expertise || "[]").join(", "),
          servicesOffered: data.guide.servicesOffered,
          hourlyRate: data.guide.hourlyRate,
          phone: data.guide.phone,
          locationName: data.guide.locationName,
          experienceYears: data.guide.experienceYears,
        });
      }
    }
  };

  useEffect(() => {
    if (user && hasPerm("manage_guides")) {
      loadGuide();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const saveGuideProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuideMsg(null);
    const res = await fetch("/api/guides", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...guideForm,
        languages: guideForm.languages.split(",").map((s) => s.trim()).filter(Boolean),
        expertise: guideForm.expertise.split(",").map((s) => s.trim()).filter(Boolean),
      }),
    });
    const data = await res.json();
    setGuideMsg(data.message || data.error);
    if (res.ok) loadGuide();
  };

  const updateBooking = async (bookingId: string, status: "CONFIRMED" | "DECLINED") => {
    await fetch("/api/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId, status }),
    });
    loadGuide();
  };

  if (loadingAuth) {
    return <div className="max-w-7xl mx-auto p-8">Loading dashboard...</div>;
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto p-12 text-center space-y-4">
        <h1 className="text-2xl font-bold">Sign in to access your Dashboard</h1>
        <Link
          href="/login"
          className="inline-block px-6 py-3 rounded-xl bg-[#1b4332] text-white font-semibold text-sm"
        >
          Go to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#1b4332] to-[#0284c7] text-white p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4 shadow-lg">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-0.5 rounded-full bg-white/20 text-xs font-bold uppercase">
              {user.roleLabel}
            </span>
            <ContributionTierBadge score={user.contributionScore} />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">
            Welcome back, {user.fullName}
          </h1>
          <p className="text-xs sm:text-sm text-emerald-100">
            Email: {user.email} • Media Consent: <strong>{user.mediaConsent}</strong> • Active Permissions: {user.permissions.length}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {user.roleName === "SUPER_ADMIN" && (
            <Link
              href="/admin/dashboard"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Owner Control Centre</span>
            </Link>
          )}
          {hasPerm("manage_businesses") && (
            <Link
              href="/business/dashboard"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#1b4332] font-bold text-xs sm:text-sm"
            >
              <Briefcase className="w-4 h-4" />
              <span>Business Dashboard</span>
            </Link>
          )}
          <Link
            href="/profile"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs sm:text-sm"
          >
            <span>Edit Profile</span>
          </Link>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Link href="/favourites" className="card-elevated rounded-2xl p-4 space-y-1.5">
          <Bookmark className="w-5 h-5 text-rose-500" />
          <div className="font-bold text-sm">Saved Favourites</div>
          <div className="text-xs text-slate-500">Your bookmarked spots</div>
        </Link>
        <Link href="/my-trips" className="card-elevated rounded-2xl p-4 space-y-1.5">
          <Calendar className="w-5 h-5 text-[#0284c7]" />
          <div className="font-bold text-sm">Smart Travel Planner</div>
          <div className="text-xs text-slate-500">Itineraries & bookings</div>
        </Link>
        <Link href="/my-submissions" className="card-elevated rounded-2xl p-4 space-y-1.5">
          <PlusCircle className="w-5 h-5 text-[#2d6a4f]" />
          <div className="font-bold text-sm">Community Studio</div>
          <div className="text-xs text-slate-500">Add attractions & events</div>
        </Link>
        <Link href="/notifications" className="card-elevated rounded-2xl p-4 space-y-1.5">
          <Bell className="w-5 h-5 text-amber-500" />
          <div className="font-bold text-sm">Notifications ({unreadNotifications})</div>
          <div className="text-xs text-slate-500">Approvals & alerts</div>
        </Link>
      </div>

      {/* Guide Management Module (only if user has manage_guides permission) */}
      {hasPerm("manage_guides") && (
        <div className="card-elevated rounded-2xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-[#0284c7]" />
              <h2 className="text-xl font-bold">Tourism Guide Profile & Bookings</h2>
            </div>
            {guideData?.isVerified ? (
              <VerifiedBadge label="Verified Guide" />
            ) : (
              <span className="text-xs px-3 py-1 rounded-full bg-amber-100 text-amber-900 font-semibold">
                Status: {guideData?.verificationStatus || "Not Registered Yet"}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={saveGuideProfile} className="space-y-3">
              <textarea
                required
                rows={3}
                value={guideForm.bio}
                onChange={(e) => setGuideForm({ ...guideForm, bio: e.target.value })}
                placeholder="Your guiding background, ecology/heritage focus..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={guideForm.locationName}
                  onChange={(e) => setGuideForm({ ...guideForm, locationName: e.target.value })}
                  placeholder="Base location (e.g. Madikeri)"
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  value={guideForm.phone}
                  onChange={(e) => setGuideForm({ ...guideForm, phone: e.target.value })}
                  placeholder="Contact phone"
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={guideForm.languages}
                  onChange={(e) => setGuideForm({ ...guideForm, languages: e.target.value })}
                  placeholder="Languages (comma separated)"
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  value={guideForm.expertise}
                  onChange={(e) => setGuideForm({ ...guideForm, expertise: e.target.value })}
                  placeholder="Expertise (comma separated)"
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <input
                type="text"
                required
                value={guideForm.servicesOffered}
                onChange={(e) => setGuideForm({ ...guideForm, servicesOffered: e.target.value })}
                placeholder="Services offered (e.g. Half-day rainforest walk)"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold block mb-1">Hourly Rate (₹)</label>
                  <input
                    type="number"
                    min={100}
                    value={guideForm.hourlyRate}
                    onChange={(e) => setGuideForm({ ...guideForm, hourlyRate: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold block mb-1">Experience (Years)</label>
                  <input
                    type="number"
                    min={0}
                    value={guideForm.experienceYears}
                    onChange={(e) =>
                      setGuideForm({ ...guideForm, experienceYears: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              {guideMsg && <div className="text-xs font-semibold text-emerald-600">{guideMsg}</div>}
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#1b4332] hover:bg-[#2d6a4f] text-white text-sm font-semibold cursor-pointer"
              >
                Save Guide Profile
              </button>
            </form>

            <div className="space-y-3">
              <h3 className="font-bold text-sm">Incoming Tour Booking Requests</h3>
              {!guideData || guideData.bookings.length === 0 ? (
                <div className="text-xs text-slate-500 bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4">
                  No booking requests yet.
                </div>
              ) : (
                guideData.bookings.map((bk) => (
                  <div
                    key={bk.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 text-xs space-y-2"
                  >
                    <div className="flex justify-between font-bold">
                      <span>
                        {bk.tourist.fullName} ({bk.groupSize} guests)
                      </span>
                      <span className="text-[#0284c7]">{bk.status}</span>
                    </div>
                    <div className="text-slate-500">
                      Date: {new Date(bk.bookingDate).toLocaleDateString()} • Phone: {bk.tourist.phone}
                    </div>
                    {bk.notes && <p className="italic">{bk.notes}</p>}
                    {bk.status === "PENDING" && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => updateBooking(bk.id, "CONFIRMED")}
                          className="px-3 py-1 rounded-lg bg-[#2d6a4f] text-white font-semibold cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => updateBooking(bk.id, "DECLINED")}
                          className="px-3 py-1 rounded-lg border border-rose-300 text-rose-600 font-semibold cursor-pointer"
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Smart Recommendations */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold flex items-center gap-2 text-[#1b4332] dark:text-emerald-300">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <span>Smart Destination Recommendations For You</span>
          </h2>
          <Link href="/settings" className="text-xs font-semibold text-[#0284c7] flex items-center gap-1">
            <Settings className="w-3.5 h-3.5" />
            <span>Settings & Permissions</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {recommendations.map((d) => (
            <Link
              key={d.id}
              href={`/destination/${d.id}`}
              className="card-elevated rounded-2xl overflow-hidden flex items-center gap-3 p-3"
            >
              <img
                src={d.images[0]?.url || "/images/forest-trail.jpg"}
                alt={d.title}
                className="w-20 h-20 rounded-xl object-cover shrink-0"
              />
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-[#0284c7] flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {d.locationName}
                </div>
                <div className="font-bold text-sm truncate">{d.title}</div>
                <div className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                  <Compass className="w-3 h-3" />
                  <span>{d.category.replace("_", " ")}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
