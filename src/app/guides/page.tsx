"use client";

import React, { useEffect, useState } from "react";
import { Compass, Languages, MapPin, Phone, Star, UserCheck } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { VerifiedBadge } from "@/components/Badges";

interface GuideItem {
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
  ratingAvg: number;
  totalReviews: number;
  user: {
    id: string;
    fullName: string;
    profilePictureUrl: string | null;
    contributionScore: number;
  };
}

export default function GuidesPage() {
  const { user } = useApp();
  const [guides, setGuides] = useState<GuideItem[]>([]);
  const [languageFilter, setLanguageFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const [selectedGuide, setSelectedGuide] = useState<GuideItem | null>(null);
  const [bookingDate, setBookingDate] = useState("");
  const [groupSize, setGroupSize] = useState(2);
  const [contactPhone, setContactPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (languageFilter) params.set("language", languageFilter);
    const res = await fetch(`/api/guides?${params.toString()}`);
    const data = await res.json();
    setGuides(data.guides || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [languageFilter]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGuide) return;
    setMsg(null);
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        guideId: selectedGuide.id,
        bookingDate,
        groupSize,
        contactPhone: contactPhone || user?.phone || "",
        notes,
      }),
    });
    const data = await res.json();
    setMsg(data.message || data.error);
    if (res.ok) {
      setTimeout(() => {
        setSelectedGuide(null);
        setMsg(null);
      }, 1200);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0284c7]">
            <UserCheck className="w-4 h-4" />
            <span>Verified Community Naturalists & Storytellers</span>
          </div>
          <h1 className="text-3xl font-bold text-[#1b4332] dark:text-emerald-300">
            Local Tourism Guides
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Explore safely with vetted local guides speaking English, Kannada, Hindi, and regional dialects.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2">
          <Languages className="w-4 h-4 text-[#0284c7]" />
          <select
            value={languageFilter}
            onChange={(e) => setLanguageFilter(e.target.value)}
            className="bg-transparent text-sm font-medium outline-none"
          >
            <option value="">All Languages</option>
            <option value="English">English</option>
            <option value="Kannada">Kannada</option>
            <option value="Hindi">Hindi</option>
            <option value="Tulu">Tulu</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <div key={i} className="h-64 rounded-2xl bg-white/50 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : guides.length === 0 ? (
        <div className="card-elevated rounded-2xl p-10 text-center text-slate-500">
          No verified guides found for this language filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {guides.map((g) => {
            let langs: string[] = [];
            let exp: string[] = [];
            try {
              langs = JSON.parse(g.languages || "[]");
              exp = JSON.parse(g.expertise || "[]");
            } catch {
              // ignore
            }
            return (
              <div key={g.id} className="card-elevated rounded-2xl p-6 space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#1b4332] to-[#0284c7] text-white font-bold text-xl flex items-center justify-center shrink-0 overflow-hidden">
                        {g.user.profilePictureUrl ? (
                          <img
                            src={g.user.profilePictureUrl}
                            alt={g.user.fullName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          g.user.fullName.charAt(0)
                        )}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-bold text-lg">{g.user.fullName}</h2>
                          {g.isVerified && <VerifiedBadge label="Verified Guide" />}
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#0284c7]" />
                            {g.locationName}
                          </span>
                          <span>• {g.experienceYears} yrs exp</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-extrabold text-lg text-[#1b4332] dark:text-emerald-300">
                        ₹{g.hourlyRate}
                        <span className="text-xs font-normal text-slate-500">/hr</span>
                      </div>
                      <div className="flex items-center justify-end gap-1 text-xs font-bold text-amber-600">
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        <span>
                          {g.ratingAvg.toFixed(1)} ({g.totalReviews})
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-300">{g.bio}</p>

                  <div className="text-xs space-y-1.5">
                    <div>
                      <span className="font-semibold">Languages: </span>
                      <span className="text-slate-600 dark:text-slate-300">{langs.join(", ")}</span>
                    </div>
                    <div>
                      <span className="font-semibold">Services: </span>
                      <span className="text-slate-600 dark:text-slate-300">{g.servicesOffered}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {exp.map((tag, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] px-2.5 py-0.5 rounded-full bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-800"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500 flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-[#2d6a4f]" />
                    {g.phone}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) return alert("Please sign in to send a guide booking request.");
                      setSelectedGuide(g);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1b4332] hover:bg-[#2d6a4f] text-white text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    <Compass className="w-4 h-4" />
                    <span>Request Booking</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedGuide && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleBook}
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-bold text-lg">Book Guide: {selectedGuide.user.fullName}</h3>
            <div>
              <label className="text-xs font-semibold block mb-1">Tour Date</label>
              <input
                type="date"
                required
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold block mb-1">Group Size</label>
                <input
                  type="number"
                  min={1}
                  max={25}
                  value={groupSize}
                  onChange={(e) => setGroupSize(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">Contact Phone</label>
                <input
                  type="text"
                  required
                  value={contactPhone || user?.phone || ""}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Preferred trail, language, or accessibility requests..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            />
            {msg && <div className="text-xs font-semibold text-emerald-600">{msg}</div>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedGuide(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#1b4332] text-white text-sm font-semibold"
              >
                Send Booking Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
