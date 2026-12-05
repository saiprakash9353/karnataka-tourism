"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, MapPin, PlusCircle, Sparkles } from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface EventItem {
  id: string;
  title: string;
  description: string;
  category: string;
  traditionStory: string | null;
  locationName: string;
  startDate: string;
  endDate: string;
  imageUrl: string | null;
  organizer: { fullName: string };
}

export default function EventsPage() {
  const { hasPerm } = useApp();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [category, setCategory] = useState("ALL");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const url = category === "ALL" ? "/api/events" : `/api/events?category=${category}`;
    fetch(url)
      .then((r) => r.json())
      .then((d) => setEvents(d.events || []))
      .finally(() => setLoading(false));
  }, [category]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0284c7]">
            <Sparkles className="w-4 h-4" />
            <span>Living Culture, Festivals & Eco-Drives</span>
          </div>
          <h1 className="text-3xl font-bold text-[#1b4332] dark:text-emerald-300">
            Local Events & Community Traditions
          </h1>
        </div>
        {hasPerm("publish_events") && (
          <Link
            href="/my-submissions"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1b4332] hover:bg-[#2d6a4f] text-white text-sm font-semibold"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Publish Event / Tradition</span>
          </Link>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {["ALL", "FESTIVAL", "CULTURAL", "ECO_DRIVE", "WORKSHOP", "MARKET"].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
              category === c
                ? "bg-[#1b4332] text-white"
                : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            }`}
          >
            {c.replace("_", " ")}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <div key={i} className="h-72 rounded-2xl bg-white/50 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="card-elevated rounded-2xl p-10 text-center text-slate-500">
          No upcoming events in this category.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {events.map((ev) => (
            <div key={ev.id} className="card-elevated rounded-2xl overflow-hidden flex flex-col">
              <img
                src={ev.imageUrl || "/images/cultural-festival.jpg"}
                alt={ev.title}
                className="h-52 w-full object-cover"
              />
              <div className="p-6 space-y-3 flex-1">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200">
                    {ev.category.replace("_", " ")}
                  </span>
                  <span className="flex items-center gap-1 text-[#0284c7]">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(ev.startDate).toLocaleDateString()} –{" "}
                    {new Date(ev.endDate).toLocaleDateString()}
                  </span>
                </div>
                <h2 className="text-xl font-bold">{ev.title}</h2>
                <div className="text-xs text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#2d6a4f]" />
                  <span>
                    {ev.locationName} • Organized by {ev.organizer.fullName}
                  </span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300">{ev.description}</p>
                {ev.traditionStory && (
                  <div className="bg-[#f5efe6] dark:bg-slate-800/80 rounded-xl p-3.5 text-xs space-y-1">
                    <div className="font-bold text-[#1b4332] dark:text-emerald-300">
                      Local Culture & Tradition Story
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{ev.traditionStory}</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
