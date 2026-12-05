"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { MapPin, PlusCircle, QrCode, Star } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { EcoBadge, HiddenGemBadge } from "@/components/Badges";
import {
  getCategoryLabel,
  KARNATAKA_DISTRICTS,
  TOURIST_CATEGORIES,
} from "@/lib/karnataka";

interface Dest {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  locationName: string;
  taluk: string;
  district: string;
  bestTimeToVisit: string;
  recommendedDuration: string;
  entryFee: string;
  budgetTier: string;
  ecoRating: number;
  isHiddenGem: boolean;
  isEcoCertified: boolean;
  ratingAvg: number | null;
  genuineReviewCount: number;
  images: { url: string }[];
}

export default function DestinationsPage() {
  const { hasPerm } = useApp();
  const [destinations, setDestinations] = useState<Dest[]>([]);
  const [category, setCategory] = useState("ALL");
  const [district, setDistrict] = useState("");
  const [sort, setSort] = useState("popular");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== "ALL") params.set("category", category);
    if (district) params.set("district", district);
    if (sort) params.set("sort", sort);
    fetch(`/api/destinations?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setDestinations(d.destinations || []))
      .finally(() => setLoading(false));
  }, [category, district, sort]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#1b4332] dark:text-emerald-300">
            Karnataka Destinations Directory (All 31 Districts)
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Verified destinations across historical forts, waterfalls, wildlife sanctuaries, beaches, temples, and hidden rural gems.
          </p>
        </div>
        {hasPerm("create_destinations") && (
          <Link
            href="/my-submissions"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1b4332] hover:bg-[#2d6a4f] text-white text-sm font-semibold"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Submit Local Destination</span>
          </Link>
        )}
      </div>

      <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold outline-none"
          >
            <option value="ALL">All 21 Tourist Categories</option>
            {TOURIST_CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold outline-none"
          >
            <option value="">All 31 Karnataka Districts</option>
            {KARNATAKA_DISTRICTS.map((dist) => (
              <option key={dist} value={dist}>
                {dist}
              </option>
            ))}
          </select>
        </div>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="rounded-xl border border-emerald-700/30 bg-emerald-50 dark:bg-slate-800 px-3 py-2 text-xs font-bold text-[#1b4332] dark:text-emerald-300 outline-none"
        >
          <option value="popular">Most Popular</option>
          <option value="rating">Highest Rated (Genuine Reviews)</option>
          <option value="verified">Recently Verified</option>
          <option value="budget">Budget-Friendly</option>
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-80 rounded-2xl bg-white/50 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : destinations.length === 0 ? (
        <div className="card-elevated rounded-2xl p-10 text-center text-slate-500">
          No approved destinations matched these filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {destinations.map((d) => (
            <Link
              key={d.id}
              href={`/destination/${d.id}`}
              className="card-elevated rounded-2xl overflow-hidden flex flex-col group"
            >
              <div className="relative h-52">
                <img
                  src={d.images[0]?.url || "/images/forest-trail.jpg"}
                  alt={d.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                  {d.isEcoCertified && <EcoBadge />}
                  {d.isHiddenGem && <HiddenGemBadge />}
                </div>
                <div className="absolute bottom-3 right-3 bg-black/60 text-white px-2 py-1 rounded-lg text-[11px] flex items-center gap-1">
                  <QrCode className="w-3 h-3" />
                  <span>QR Info</span>
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between text-xs text-[#0284c7] font-semibold">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {d.taluk}, {d.district}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {getCategoryLabel(d.category).split(" ")[0]}
                    </span>
                  </div>
                  <h2 className="font-bold text-lg mt-1">{d.title}</h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2 mt-1">
                    {d.subtitle}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    {d.ratingAvg !== null ? (
                      <>
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        <span>
                          {d.ratingAvg}/5 ({d.genuineReviewCount})
                        </span>
                      </>
                    ) : (
                      <span>{d.recommendedDuration}</span>
                    )}
                  </span>
                  <span className="font-semibold text-[#1b4332] dark:text-emerald-400">
                    {d.bestTimeToVisit}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
