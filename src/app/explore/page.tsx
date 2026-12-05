"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Compass,
  Filter,
  Leaf,
  LocateFixed,
  MapPin,
  Search,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { InteractiveMap, MapMarker } from "@/components/InteractiveMap";
import { EcoBadge, HiddenGemBadge } from "@/components/Badges";
import {
  getCategoryLabel,
  KARNATAKA_DISTRICTS_META,
  TOURIST_CATEGORIES,
} from "@/lib/karnataka";

interface DestinationItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  locationName: string;
  taluk: string;
  district: string;
  latitude: number;
  longitude: number;
  bestTimeToVisit: string;
  recommendedDuration: string;
  tripType: string;
  budgetTier: string;
  ecoRating: number;
  isHiddenGem: boolean;
  isEcoCertified: boolean;
  isFamilyFriendly: boolean;
  isAdventure: boolean;
  popularityScore: number;
  accessibilityInfo: string;
  googleMapsUrl: string;
  lastVerifiedAt: string;
  ratingAvg: number | null;
  genuineReviewCount: number;
  distanceKm: number | null;
  images: { url: string }[];
  _count: { reviews: number; favourites: number };
}

function ExploreContent() {
  const searchParams = useSearchParams();
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [regionFilter, setRegionFilter] = useState("ALL");
  const [district, setDistrict] = useState(searchParams.get("district") || "");
  const [taluk, setTaluk] = useState("");
  const [category, setCategory] = useState(searchParams.get("category") || "ALL");
  const [season, setSeason] = useState("ALL");
  const [budget, setBudget] = useState("ALL");
  const [tripType, setTripType] = useState("ALL");
  const [sort, setSort] = useState("popular");

  const [hiddenGem, setHiddenGem] = useState(searchParams.get("hiddenGem") === "true");
  const [ecoOnly, setEcoOnly] = useState(searchParams.get("eco") === "true");
  const [familyOnly, setFamilyOnly] = useState(false);
  const [adventureOnly, setAdventureOnly] = useState(false);

  const [nearCoords, setNearCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [radiusKm, setRadiusKm] = useState<string>("");

  const [destinations, setDestinations] = useState<DestinationItem[]>([]);
  const [districtCounts, setDistrictCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  const fetchDestinations = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (district) params.set("district", district);
    if (taluk.trim()) params.set("taluk", taluk.trim());
    if (category !== "ALL") params.set("category", category);
    if (season !== "ALL") params.set("season", season);
    if (budget !== "ALL") params.set("budget", budget);
    if (tripType !== "ALL") params.set("tripType", tripType);
    if (sort) params.set("sort", sort);
    if (hiddenGem) params.set("hiddenGem", "true");
    if (ecoOnly) params.set("eco", "true");
    if (familyOnly) params.set("familyFriendly", "true");
    if (adventureOnly) params.set("adventure", "true");
    if (nearCoords) {
      params.set("nearLat", String(nearCoords.lat));
      params.set("nearLng", String(nearCoords.lng));
      if (radiusKm) params.set("radiusKm", radiusKm);
    }

    try {
      const res = await fetch(`/api/destinations?${params.toString()}`);
      const data = await res.json();
      setDestinations(data.destinations || []);
      setDistrictCounts(data.districtCounts || {});
    } catch {
      setDestinations([]);
    } finally {
      setLoading(false);
    }
  }, [
    q,
    district,
    taluk,
    category,
    season,
    budget,
    tripType,
    sort,
    hiddenGem,
    ecoOnly,
    familyOnly,
    adventureOnly,
    nearCoords,
    radiusKm,
  ]);

  useEffect(() => {
    fetchDestinations();
  }, [fetchDestinations]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setNearCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSort("nearest");
        if (!radiusKm) setRadiusKm("150");
      },
      () => {
        // Fallback to Bengaluru center if user declines browser geolocation
        setNearCoords({ lat: 12.9716, lng: 77.5946 });
        setSort("nearest");
      }
    );
  };

  const resetAllFilters = () => {
    setQ("");
    setRegionFilter("ALL");
    setDistrict("");
    setTaluk("");
    setCategory("ALL");
    setSeason("ALL");
    setBudget("ALL");
    setTripType("ALL");
    setSort("popular");
    setHiddenGem(false);
    setEcoOnly(false);
    setFamilyOnly(false);
    setAdventureOnly(false);
    setNearCoords(null);
    setRadiusKm("");
  };

  const selectedDistrictMeta = KARNATAKA_DISTRICTS_META.find((d) => d.name === district);
  const visibleDistricts =
    regionFilter === "ALL"
      ? KARNATAKA_DISTRICTS_META
      : KARNATAKA_DISTRICTS_META.filter((d) => d.region === regionFilter);

  const regions = [
    "ALL",
    "Malnad & Western Ghats",
    "Karavali Coast",
    "Kalyana Karnataka",
    "Kittur Karnataka",
    "Old Mysuru",
    "Central Karnataka",
    "Bengaluru Region",
  ];

  const markers: MapMarker[] = destinations.map((d) => ({
    id: d.id,
    title: d.title,
    subtitle: `${d.taluk}, ${d.district} • ${getCategoryLabel(d.category)}`,
    district: d.district,
    latitude: d.latitude,
    longitude: d.longitude,
    popularityScore: d.popularityScore,
    googleMapsUrl: d.googleMapsUrl,
    href: `/destination/${d.id}`,
    type: "DESTINATION",
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0284c7]">
            <Compass className="w-4 h-4" />
            <span>NammaGram — Complete 31-District Karnataka Explorer</span>
          </div>
          <h1 className="text-3xl font-bold text-[#1b4332] dark:text-emerald-300">
            Explore All 31 Districts of Karnataka
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Search verified monuments, hidden gems, waterfalls, wildlife sanctuaries, temples, beaches, and rural crafts.
          </p>
        </div>

        <button
          type="button"
          onClick={handleUseMyLocation}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0284c7] hover:bg-sky-700 text-white text-xs sm:text-sm font-semibold cursor-pointer shadow-sm"
        >
          <LocateFixed className="w-4 h-4" />
          <span>{nearCoords ? "Nearby Mode Active" : "Find Nearby Destinations"}</span>
        </button>
      </div>

      {/* All 31 Districts Interactive Selector */}
      <div className="glass-panel rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold uppercase tracking-wider text-[#1b4332] dark:text-emerald-300">
            31 Districts Directory ({Object.keys(districtCounts).length} active districts)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {regions.map((reg) => (
              <button
                key={reg}
                type="button"
                onClick={() => setRegionFilter(reg)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                  regionFilter === reg
                    ? "bg-[#1b4332] text-white"
                    : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                }`}
              >
                {reg === "ALL" ? "All Regions" : reg}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => {
              setDistrict("");
              setTaluk("");
            }}
            className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
              district === ""
                ? "bg-[#0284c7] text-white"
                : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            }`}
          >
            All 31 Districts
          </button>
          {visibleDistricts.map((d) => (
            <button
              key={d.name}
              type="button"
              onClick={() => {
                setDistrict(d.name);
                setTaluk("");
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                district === d.name
                  ? "bg-[#1b4332] text-white font-bold"
                  : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-[#2d6a4f]"
              }`}
            >
              {d.name}{" "}
              <span className="opacity-70 text-[10px]">({districtCounts[d.name] ?? 0})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Advanced Search & Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          fetchDestinations();
        }}
        className="glass-panel rounded-2xl p-4 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-4 flex items-center gap-2 bg-white dark:bg-slate-900 rounded-xl px-3 py-2.5 border border-slate-200 dark:border-slate-700">
            <Search className="w-4 h-4 text-[#2d6a4f] shrink-0" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Place name, food, fort, waterfall..."
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>

          <div className="lg:col-span-3 flex items-center gap-2 bg-white dark:bg-slate-900 rounded-xl px-3 py-2.5 border border-slate-200 dark:border-slate-700">
            <MapPin className="w-4 h-4 text-[#0284c7] shrink-0" />
            <select
              value={district}
              onChange={(e) => {
                setDistrict(e.target.value);
                setTaluk("");
              }}
              className="w-full bg-transparent text-sm outline-none"
            >
              <option value="">All 31 Districts</option>
              {KARNATAKA_DISTRICTS_META.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name} ({districtCounts[d.name] ?? 0})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-xl px-3 py-2.5 border border-slate-200 dark:border-slate-700">
            <input
              type="text"
              list="taluk-options"
              value={taluk}
              onChange={(e) => setTaluk(e.target.value)}
              placeholder="Taluk..."
              className="w-full bg-transparent text-sm outline-none"
            />
            <datalist id="taluk-options">
              {(selectedDistrictMeta?.taluks || []).map((tk) => (
                <option key={tk} value={tk} />
              ))}
            </datalist>
          </div>

          <div className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-xl px-3 py-2.5 border border-slate-200 dark:border-slate-700">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-transparent text-sm font-medium outline-none"
            >
              <option value="ALL">All 21 Categories</option>
              {TOURIST_CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 2: Trip Type, Budget, Season, Radius, Sort */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
          <select
            value={tripType}
            onChange={(e) => setTripType(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-medium"
          >
            <option value="ALL">Any Trip Duration</option>
            <option value="ONE_DAY">One-Day Trips</option>
            <option value="TWO_DAY">Two-Day Trips</option>
            <option value="WEEKEND">Weekend Trips</option>
          </select>

          <select
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-medium"
          >
            <option value="ALL">Any Budget</option>
            <option value="BUDGET">Budget-Friendly</option>
            <option value="MODERATE">Moderate</option>
            <option value="PREMIUM">Premium</option>
          </select>

          <select
            value={season}
            onChange={(e) => setSeason(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-medium"
          >
            <option value="ALL">Any Season</option>
            <option value="October">Winter / Oct–Mar</option>
            <option value="July">Monsoon / Jul–Sep</option>
            <option value="Year-round">Year-Round</option>
          </select>

          <select
            value={radiusKm}
            onChange={(e) => {
              const v = e.target.value;
              setRadiusKm(v);
              if (v && !nearCoords) {
                setNearCoords({
                  lat: selectedDistrictMeta?.latitude ?? 12.9716,
                  lng: selectedDistrictMeta?.longitude ?? 77.5946,
                });
              }
            }}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-medium"
          >
            <option value="">Any Distance</option>
            <option value="50">Within 50 km</option>
            <option value="100">Within 100 km</option>
            <option value="200">Within 200 km</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-xl border border-emerald-700/30 bg-emerald-50 dark:bg-slate-800 px-3 py-2 font-bold text-[#1b4332] dark:text-emerald-300"
          >
            <option value="popular">Sort: Most Popular</option>
            <option value="rating">Sort: Highest Rated</option>
            <option value="verified">Sort: Recently Verified</option>
            <option value="nearest">Sort: Nearest Destination</option>
            <option value="budget">Sort: Budget-Friendly</option>
          </select>

          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Search</span>
          </button>
        </div>

        {/* Attribute Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setHiddenGem((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                hiddenGem
                  ? "bg-amber-500 text-white border-amber-500"
                  : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Hidden Places</span>
            </button>
            <button
              type="button"
              onClick={() => setFamilyOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                familyOnly
                  ? "bg-[#0284c7] text-white border-[#0284c7]"
                  : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Family-Friendly</span>
            </button>
            <button
              type="button"
              onClick={() => setAdventureOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                adventureOnly
                  ? "bg-purple-600 text-white border-purple-600"
                  : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700"
              }`}
            >
              <span>Adventure</span>
            </button>
            <button
              type="button"
              onClick={() => setEcoOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                ecoOnly
                  ? "bg-[#2d6a4f] text-white border-[#2d6a4f]"
                  : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700"
              }`}
            >
              <Leaf className="w-3.5 h-3.5" />
              <span>Eco-Tourism</span>
            </button>
          </div>

          <button
            type="button"
            onClick={resetAllFilters}
            className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      </form>

      {/* Interactive Karnataka Map with all 31 districts + destination markers */}
      <InteractiveMap
        markers={markers}
        height="420px"
        showHeatmapToggle
        defaultHeatmap={false}
        showDistrictsToggle
        defaultShowDistricts={true}
        districtCounts={districtCounts}
        selectedDistrict={district}
        onSelectDistrict={(dName) => setDistrict(dName)}
      />

      {/* Results Header */}
      <div className="flex items-center justify-between text-sm">
        <div className="font-bold text-[#1b4332] dark:text-emerald-300">
          Showing {destinations.length} verified destination{destinations.length === 1 ? "" : "s"}
          {district ? ` in ${district}` : " across Karnataka"}
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-72 rounded-2xl bg-white/50 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : destinations.length === 0 ? (
        <div className="card-elevated rounded-2xl p-10 text-center space-y-2">
          <p className="font-semibold text-lg">No destinations matched your filters.</p>
          <p className="text-sm text-slate-500">Try resetting filters or selecting another Karnataka district.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {destinations.map((d) => (
            <Link
              key={d.id}
              href={`/destination/${d.id}`}
              className="card-elevated rounded-2xl overflow-hidden flex flex-col group"
            >
              <div className="relative h-48 overflow-hidden">
                <img
                  src={d.images[0]?.url || "/images/forest-trail.jpg"}
                  alt={d.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                  {d.isEcoCertified && <EcoBadge />}
                  {d.isHiddenGem && <HiddenGemBadge />}
                </div>
                {d.distanceKm !== null && (
                  <div className="absolute bottom-3 right-3 bg-black/70 text-white px-2.5 py-1 rounded-lg text-[11px] font-bold">
                    {d.distanceKm} km away
                  </div>
                )}
              </div>
              <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#0284c7]">
                    <span>
                      {d.taluk}, {d.district}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {d.budgetTier}
                    </span>
                  </div>
                  <h3 className="font-bold text-lg mt-1 group-hover:text-[#1b4332] dark:group-hover:text-emerald-300">
                    {d.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2 mt-1">
                    {d.subtitle}
                  </p>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1">
                    {d.ratingAvg !== null ? (
                      <>
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        <span>
                          {d.ratingAvg} ({d.genuineReviewCount})
                        </span>
                      </>
                    ) : (
                      <span>{d.recommendedDuration}</span>
                    )}
                  </span>
                  <span className="font-semibold text-[#1b4332] dark:text-emerald-400">
                    {getCategoryLabel(d.category).split(" ")[0]} →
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

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto p-8">Loading Karnataka explorer...</div>}>
      <ExploreContent />
    </Suspense>
  );
}
