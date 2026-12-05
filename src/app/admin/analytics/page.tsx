"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { InteractiveMap } from "@/components/InteractiveMap";

interface AnalyticsPayload {
  metrics: {
    totalUsers: number;
    activeUsers: number;
    totalDestinations: number;
    totalBusinesses: number;
    totalGuides: number;
    totalMedia: number;
    totalReviews: number;
    totalBookings: number;
    totalEvents: number;
  };
  popularDestinations: {
    id: string;
    title: string;
    locationName: string;
    viewCount: number;
    popularityScore: number;
    latitude: number;
    longitude: number;
  }[];
  roleDistribution: { name: string; label: string; count: number }[];
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsPayload | null>(null);

  useEffect(() => {
    fetch("/api/admin/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then(setData);
  }, []);

  return (
    <AdminShell
      title="Platform Analytics & Tourism Heatmap"
      subtitle="Engagement statistics, role breakdown, and visitor density distribution."
    >
      {!data ? (
        <div className="p-8 text-sm text-slate-500">Loading analytics...</div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="card-elevated rounded-2xl p-4">
              <div className="text-2xl font-extrabold">{data.metrics.totalUsers}</div>
              <div className="text-xs text-slate-500">Total Registered Users</div>
            </div>
            <div className="card-elevated rounded-2xl p-4">
              <div className="text-2xl font-extrabold">{data.metrics.totalMedia}</div>
              <div className="text-xs text-slate-500">Total Media Uploads</div>
            </div>
            <div className="card-elevated rounded-2xl p-4">
              <div className="text-2xl font-extrabold">{data.metrics.totalBookings}</div>
              <div className="text-xs text-slate-500">Total Guide/Stay Bookings</div>
            </div>
            <div className="card-elevated rounded-2xl p-4">
              <div className="text-2xl font-extrabold">{data.metrics.totalGuides}</div>
              <div className="text-xs text-slate-500">Registered Guides</div>
            </div>
            <div className="card-elevated rounded-2xl p-4">
              <div className="text-2xl font-extrabold">{data.metrics.totalReviews}</div>
              <div className="text-xs text-slate-500">Published Reviews</div>
            </div>
            <div className="card-elevated rounded-2xl p-4">
              <div className="text-2xl font-extrabold">{data.metrics.totalEvents}</div>
              <div className="text-xs text-slate-500">Cultural Events</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card-elevated rounded-2xl p-5 space-y-3">
              <h2 className="font-bold text-base">Most Popular Destinations</h2>
              {data.popularDestinations.map((d) => (
                <div key={d.id} className="space-y-1 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span>{d.title}</span>
                    <span>
                      {d.viewCount} views (Score {d.popularityScore})
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#1b4332] to-[#0284c7]"
                      style={{ width: `${Math.min(100, d.popularityScore)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="card-elevated rounded-2xl p-5 space-y-3">
              <h2 className="font-bold text-base">User Role Distribution</h2>
              {data.roleDistribution.map((r) => (
                <div
                  key={r.name}
                  className="flex items-center justify-between text-xs border-b border-slate-100 dark:border-slate-800 pb-2"
                >
                  <span className="font-semibold">{r.label}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-sky-900/50 font-bold">
                    {r.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <InteractiveMap
            markers={data.popularDestinations.map((d) => ({
              id: d.id,
              title: d.title,
              subtitle: `${d.locationName} • ${d.viewCount} views`,
              latitude: d.latitude,
              longitude: d.longitude,
              popularityScore: d.popularityScore,
              href: `/destination/${d.id}`,
            }))}
            height="360px"
            defaultHeatmap={true}
          />
        </div>
      )}
    </AdminShell>
  );
}
