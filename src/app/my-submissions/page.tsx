"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, CheckCircle2, MapPin, PlusCircle, Sparkles } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { MediaUploader } from "@/components/MediaUploadPermissionModal";
import { KARNATAKA_DISTRICTS, TOURIST_CATEGORIES } from "@/lib/karnataka";

interface SubmissionDest {
  id: string;
  title: string;
  locationName: string;
  category: string;
  status: string;
  moderationNote: string | null;
}

interface SubmissionEvent {
  id: string;
  title: string;
  category: string;
  locationName: string;
  startDate: string;
  status: string;
}

export default function MySubmissionsPage() {
  const { user, loadingAuth, hasPerm } = useApp();
  const [myDestinations, setMyDestinations] = useState<SubmissionDest[]>([]);
  const [myEvents, setMyEvents] = useState<SubmissionEvent[]>([]);

  // Destination form
  const [dForm, setDForm] = useState({
    title: "",
    subtitle: "",
    description: "",
    category: "HIDDEN_GEM",
    locationName: "",
    district: "Kodagu",
    latitude: 12.4244,
    longitude: 75.7382,
    bestTimeToVisit: "October to March",
    entryFee: "Free",
    accessibilityInfo: "Standard village access",
    emergencyInfo: "Dial 112 for Emergency, 108 for Ambulance",
    isHiddenGem: true,
    isEcoCertified: true,
    imageUrl: "",
  });
  const [dMsg, setDMsg] = useState<string | null>(null);
  const [dErr, setDErr] = useState<string | null>(null);

  // Event / Tradition form
  const [eForm, setEForm] = useState({
    title: "",
    description: "",
    category: "FESTIVAL",
    traditionStory: "",
    locationName: "",
    startDate: "",
    endDate: "",
    imageUrl: "",
  });
  const [eMsg, setEMsg] = useState<string | null>(null);
  const [eErr, setEErr] = useState<string | null>(null);

  const load = async () => {
    const [dRes, eRes] = await Promise.all([
      fetch("/api/destinations?mine=true"),
      fetch("/api/events?mine=true"),
    ]);
    if (dRes.ok) {
      const dd = await dRes.json();
      setMyDestinations(dd.destinations || []);
    }
    if (eRes.ok) {
      const ed = await eRes.json();
      setMyEvents(ed.events || []);
    }
  };

  useEffect(() => {
    if (user) load();
  }, [user]);

  const submitDest = async (e: React.FormEvent) => {
    e.preventDefault();
    setDMsg(null);
    setDErr(null);
    const res = await fetch("/api/destinations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dForm),
    });
    const data = await res.json();
    if (!res.ok) setDErr(data.error);
    else {
      setDMsg(data.message);
      setDForm({ ...dForm, title: "", subtitle: "", description: "", imageUrl: "" });
      load();
    }
  };

  const submitEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setEMsg(null);
    setEErr(null);
    const res = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(eForm),
    });
    const data = await res.json();
    if (!res.ok) setEErr(data.error);
    else {
      setEMsg(data.message);
      setEForm({ ...eForm, title: "", description: "", traditionStory: "", imageUrl: "" });
      load();
    }
  };

  if (loadingAuth) return <div className="max-w-6xl mx-auto p-8">Loading studio...</div>;
  if (!user) {
    return (
      <div className="max-w-md mx-auto p-12 text-center space-y-3">
        <p>Sign in to contribute destinations, traditions, and events.</p>
        <Link href="/login" className="text-[#0284c7] underline font-semibold">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="space-y-1">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0284c7]">
          <Sparkles className="w-4 h-4" />
          <span>Community Contribution Studio</span>
        </div>
        <h1 className="text-3xl font-bold text-[#1b4332] dark:text-emerald-300">
          Share Local Attractions, Hidden Gems & Cultural Events
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          All community submissions follow platform moderation rules and earn Contribution Points upon approval.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Submit Destination */}
        <div className="card-elevated rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-lg text-[#1b4332] dark:text-emerald-300">
            <MapPin className="w-5 h-5 text-[#0284c7]" />
            <span>Register Local Attraction / Hidden Gem</span>
          </div>

          {!hasPerm("create_destinations") ? (
            <div className="text-xs bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-200 p-4 rounded-xl">
              Your account role currently does not have the <code>create_destinations</code> permission. Ask the platform owner or register as a Community Member / Guide.
            </div>
          ) : (
            <form onSubmit={submitDest} className="space-y-3">
              <input
                type="text"
                required
                value={dForm.title}
                onChange={(e) => setDForm({ ...dForm, title: e.target.value })}
                placeholder="Attraction Name"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={dForm.subtitle}
                onChange={(e) => setDForm({ ...dForm, subtitle: e.target.value })}
                placeholder="Short tagline"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
              <textarea
                required
                rows={3}
                value={dForm.description}
                onChange={(e) => setDForm({ ...dForm, description: e.target.value })}
                placeholder="Describe cultural significance, eco guidelines, and highlights (min 20 chars)..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={dForm.category}
                  onChange={(e) => setDForm({ ...dForm, category: e.target.value })}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                >
                  {TOURIST_CATEGORIES.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={dForm.locationName}
                  onChange={(e) => setDForm({ ...dForm, locationName: e.target.value })}
                  placeholder="Village / Town"
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={dForm.district}
                  onChange={(e) => setDForm({ ...dForm, district: e.target.value })}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                >
                  {KARNATAKA_DISTRICTS.map((dist) => (
                    <option key={dist} value={dist}>
                      {dist} District
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={dForm.bestTimeToVisit}
                  onChange={(e) => setDForm({ ...dForm, bestTimeToVisit: e.target.value })}
                  placeholder="Best time to visit"
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="any"
                  value={dForm.latitude}
                  onChange={(e) => setDForm({ ...dForm, latitude: Number(e.target.value) })}
                  placeholder="Latitude"
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  step="any"
                  value={dForm.longitude}
                  onChange={(e) => setDForm({ ...dForm, longitude: Number(e.target.value) })}
                  placeholder="Longitude"
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <input
                type="text"
                value={dForm.accessibilityInfo}
                onChange={(e) => setDForm({ ...dForm, accessibilityInfo: e.target.value })}
                placeholder="Accessibility details"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />

              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={dForm.isHiddenGem}
                    onChange={(e) => setDForm({ ...dForm, isHiddenGem: e.target.checked })}
                  />
                  <span>Mark as Hidden Gem</span>
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={dForm.isEcoCertified}
                    onChange={(e) => setDForm({ ...dForm, isEcoCertified: e.target.checked })}
                  />
                  <span>Eco-Friendly Trail</span>
                </label>
              </div>

              <div className="pt-1 space-y-2">
                <MediaUploader
                  context="DESTINATION"
                  accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                  label="Upload Selected Photo / Video"
                  onUploaded={(url) => setDForm((prev) => ({ ...prev, imageUrl: url }))}
                />
                {dForm.imageUrl && (
                  <div className="text-xs text-emerald-700 font-medium">Attached: {dForm.imageUrl}</div>
                )}
              </div>

              {dErr && <div className="text-xs text-rose-600 bg-rose-50 p-2.5 rounded-lg">{dErr}</div>}
              {dMsg && (
                <div className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 p-2.5 rounded-lg">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{dMsg}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Submit Destination</span>
              </button>
            </form>
          )}
        </div>

        {/* Publish Cultural Event / Announcement */}
        <div className="card-elevated rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-lg text-[#1b4332] dark:text-emerald-300">
            <Calendar className="w-5 h-5 text-[#0284c7]" />
            <span>Publish Festival, Tradition or Announcement</span>
          </div>

          {!hasPerm("publish_events") ? (
            <div className="text-xs bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-200 p-4 rounded-xl">
              Your account currently lacks the <code>publish_events</code> permission.
            </div>
          ) : (
            <form onSubmit={submitEvent} className="space-y-3">
              <input
                type="text"
                required
                value={eForm.title}
                onChange={(e) => setEForm({ ...eForm, title: e.target.value })}
                placeholder="Event or Announcement Title"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={eForm.category}
                  onChange={(e) => setEForm({ ...eForm, category: e.target.value })}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                >
                  <option value="FESTIVAL">Festival</option>
                  <option value="CULTURAL">Culture & Tradition</option>
                  <option value="ECO_DRIVE">Eco-Drive</option>
                  <option value="WORKSHOP">Craft Workshop</option>
                  <option value="MARKET">Community Haat / Market</option>
                  <option value="ANNOUNCEMENT">Community Announcement</option>
                </select>
                <input
                  type="text"
                  required
                  value={eForm.locationName}
                  onChange={(e) => setEForm({ ...eForm, locationName: e.target.value })}
                  placeholder="Location"
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-semibold">Start Date</label>
                  <input
                    type="date"
                    required
                    value={eForm.startDate}
                    onChange={(e) => setEForm({ ...eForm, startDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold">End Date</label>
                  <input
                    type="date"
                    required
                    value={eForm.endDate}
                    onChange={(e) => setEForm({ ...eForm, endDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs"
                  />
                </div>
              </div>
              <textarea
                required
                rows={3}
                value={eForm.description}
                onChange={(e) => setEForm({ ...eForm, description: e.target.value })}
                placeholder="Event schedule & details..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                value={eForm.traditionStory}
                onChange={(e) => setEForm({ ...eForm, traditionStory: e.target.value })}
                placeholder="Share local culture, folklore, or heritage traditions (optional)..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
              <MediaUploader
                context="EVENT"
                label="Upload Event Poster / Photo"
                onUploaded={(url) => setEForm((prev) => ({ ...prev, imageUrl: url }))}
              />
              {eErr && <div className="text-xs text-rose-600 bg-rose-50 p-2.5 rounded-lg">{eErr}</div>}
              {eMsg && (
                <div className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 p-2.5 rounded-lg">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{eMsg}</span>
                </div>
              )}
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#0284c7] hover:bg-sky-700 text-white font-semibold text-sm cursor-pointer"
              >
                Publish Event / Tradition
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Submission Status Tracker */}
      <div className="card-elevated rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold">Your Submissions & Moderation Status</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {myDestinations.map((d) => (
            <div key={d.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 text-xs space-y-1">
              <div className="flex justify-between font-bold">
                <span>{d.title}</span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[#0284c7]">
                  {d.status}
                </span>
              </div>
              <div className="text-slate-500">
                {d.locationName} • {d.category}
              </div>
              {d.moderationNote && <div className="text-amber-700">Note: {d.moderationNote}</div>}
            </div>
          ))}
          {myEvents.map((ev) => (
            <div key={ev.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 text-xs space-y-1">
              <div className="flex justify-between font-bold">
                <span>Event: {ev.title}</span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[#0284c7]">
                  {ev.status}
                </span>
              </div>
              <div className="text-slate-500">
                {ev.locationName} • {new Date(ev.startDate).toLocaleDateString()}
              </div>
            </div>
          ))}
          {myDestinations.length === 0 && myEvents.length === 0 && (
            <p className="text-xs text-slate-500">You have not submitted any destinations or events yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
