"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  Compass,
  Leaf,
  MapPin,
  PhoneCall,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { t } from "@/lib/i18n";
import { EcoBadge, HiddenGemBadge, VerifiedBadge } from "@/components/Badges";
import { InteractiveMap, MapMarker } from "@/components/InteractiveMap";
import { KARNATAKA_DISTRICTS, TOURIST_CATEGORIES } from "@/lib/karnataka";

interface DestCard {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  locationName: string;
  district: string;
  latitude: number;
  longitude: number;
  ecoRating: number;
  isHiddenGem: boolean;
  isFeatured: boolean;
  isEcoCertified: boolean;
  popularityScore: number;
  images: { url: string }[];
  _count: { reviews: number; favourites: number };
}

interface BizCard {
  id: string;
  name: string;
  category: string;
  locationName: string;
  description: string;
  offersText: string | null;
  coverImageUrl: string | null;
  isVerified: boolean;
  marketplaceItems: string;
}

interface EventCard {
  id: string;
  title: string;
  category: string;
  locationName: string;
  startDate: string;
  imageUrl: string | null;
  traditionStory: string | null;
}

export default function HomePage() {
  const { lang } = useApp();
  const router = useRouter();
  const [searchQ, setSearchQ] = useState("");
  const [searchLocation, setSearchLocation] = useState("");
  const [searchCategory, setSearchCategory] = useState("ALL");

  const [destinations, setDestinations] = useState<DestCard[]>([]);
  const [districtCounts, setDistrictCounts] = useState<Record<string, number>>({});
  const [businesses, setBusinesses] = useState<BizCard[]>([]);
  const [events, setEvents] = useState<EventCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/destinations").then((r) => r.json()),
      fetch("/api/businesses").then((r) => r.json()),
      fetch("/api/events").then((r) => r.json()),
    ])
      .then(([dRes, bRes, eRes]) => {
        setDestinations(dRes.destinations || []);
        setDistrictCounts(dRes.districtCounts || {});
        setBusinesses(bRes.businesses || []);
        setEvents(eRes.events || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQ.trim()) params.set("q", searchQ.trim());
    if (searchLocation.trim()) params.set("district", searchLocation.trim());
    if (searchCategory !== "ALL") params.set("category", searchCategory);
    router.push(`/explore?${params.toString()}`);
  };

  const featured = destinations.filter((d) => d.isFeatured).slice(0, 3);
  const hiddenGems = destinations.filter((d) => d.isHiddenGem).slice(0, 3);
  const mapMarkers: MapMarker[] = destinations.map((d) => ({
    id: d.id,
    title: d.title,
    subtitle: `${d.locationName} • ${d.category}`,
    category: d.category,
    latitude: d.latitude,
    longitude: d.longitude,
    popularityScore: d.popularityScore,
    href: `/destination/${d.id}`,
    type: "DESTINATION",
  }));

  return (
    <div className="space-y-16 pb-12">
      {/* Hero Section */}
      <section className="relative min-h-[560px] flex items-center overflow-hidden">
        <img
          src="/images/hero-valley.jpg"
          alt="Western Ghats Misty Coffee Valley"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#0b1f17]/85 via-[#1b4332]/70 to-[#0284c7]/45" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full space-y-8">
          <div className="max-w-3xl space-y-4 animate-fade-in">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-emerald-100 text-xs sm:text-sm font-medium">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>{t(lang, "heroBadge")}</span>
            </span>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.1]">
              {t(lang, "heroTitle")}
            </h1>

            <p className="text-base sm:text-lg text-emerald-50/90 max-w-2xl leading-relaxed">
              {t(lang, "heroSubtitle")}
            </p>
          </div>

          {/* Glassmorphism Search Bar */}
          <form
            onSubmit={handleSearch}
            className="glass-panel rounded-2xl p-3 sm:p-4 max-w-4xl shadow-2xl grid grid-cols-1 sm:grid-cols-12 gap-3"
          >
            <div className="sm:col-span-5 flex items-center gap-2 bg-white/90 dark:bg-slate-900/90 rounded-xl px-3.5 py-2.5 border border-slate-200/80 dark:border-slate-700">
              <Search className="w-4 h-4 text-[#2d6a4f] shrink-0" />
              <input
                type="text"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder={t(lang, "searchPlaceholder")}
                className="w-full bg-transparent text-sm outline-none text-slate-900 dark:text-white"
              />
            </div>

            <div className="sm:col-span-3 flex items-center gap-2 bg-white/90 dark:bg-slate-900/90 rounded-xl px-3.5 py-2.5 border border-slate-200/80 dark:border-slate-700">
              <MapPin className="w-4 h-4 text-[#0284c7] shrink-0" />
              <select
                value={searchLocation}
                onChange={(e) => setSearchLocation(e.target.value)}
                className="w-full bg-transparent text-sm outline-none text-slate-900 dark:text-white"
              >
                <option value="">All 31 Districts</option>
                {KARNATAKA_DISTRICTS.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 flex items-center bg-white/90 dark:bg-slate-900/90 rounded-xl px-3 py-2.5 border border-slate-200/80 dark:border-slate-700">
              <select
                value={searchCategory}
                onChange={(e) => setSearchCategory(e.target.value)}
                className="w-full bg-transparent text-sm font-medium outline-none text-slate-900 dark:text-white"
              >
                <option value="ALL">{t(lang, "allCategories")}</option>
                {TOURIST_CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="sm:col-span-2 px-4 py-2.5 rounded-xl bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-semibold text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-md"
            >
              <span>{t(lang, "searchButton")}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Trust & Feature Pills */}
          <div className="flex flex-wrap gap-3 text-xs sm:text-sm text-white/90">
            <div className="flex items-center gap-1.5 bg-black/30 backdrop-blur px-3 py-1.5 rounded-full">
              <ShieldCheck className="w-4 h-4 text-sky-300" />
              <span>Verified Guides & Homestays</span>
            </div>
            <div className="flex items-center gap-1.5 bg-black/30 backdrop-blur px-3 py-1.5 rounded-full">
              <Leaf className="w-4 h-4 text-emerald-300" />
              <span>Eco-Rated Trails</span>
            </div>
            <div className="flex items-center gap-1.5 bg-black/30 backdrop-blur px-3 py-1.5 rounded-full">
              <Users className="w-4 h-4 text-amber-300" />
              <span>Community Governed</span>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Destinations */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs uppercase tracking-widest font-bold text-[#0284c7]">
              Curated & Verified
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1b4332] dark:text-emerald-300">
              {t(lang, "featuredDestinations")}
            </h2>
          </div>
          <Link
            href="/destinations"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1b4332] dark:text-emerald-300 hover:underline"
          >
            <span>View All Destinations</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-80 rounded-2xl bg-white/60 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featured.map((d) => (
              <Link
                key={d.id}
                href={`/destination/${d.id}`}
                className="card-elevated rounded-2xl overflow-hidden flex flex-col group"
              >
                <div className="relative h-52 overflow-hidden">
                  <img
                    src={d.images[0]?.url || "/images/forest-trail.jpg"}
                    alt={d.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    {d.isEcoCertified && <EcoBadge />}
                    {d.isHiddenGem && <HiddenGemBadge />}
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                      <span className="flex items-center gap-1 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-[#0284c7]" />
                        {d.locationName}
                      </span>
                      <span className="font-semibold text-[#2d6a4f] dark:text-emerald-400">
                        {d.category.replace("_", " ")}
                      </span>
                    </div>
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white group-hover:text-[#1b4332] dark:group-hover:text-emerald-300 transition-colors">
                      {d.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2 mt-1">
                      {d.subtitle}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      Eco {d.ecoRating}/5 • {d._count.reviews} reviews
                    </span>
                    <span className="font-semibold text-[#0284c7]">Explore →</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Hidden Gems & Eco-Tourism Split Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-br from-[#1b4332] via-[#2d6a4f] to-[#0f172a] text-white p-6 sm:p-10 shadow-xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-amber-300 text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-4 h-4" />
                <span>Community Contributed</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold">{t(lang, "hiddenGems")}</h2>
              <p className="text-sm text-emerald-100 max-w-2xl">
                Lesser-known rainforest waterfalls, ancestral craft villages, and low-impact sanctuaries shared directly by local residents.
              </p>
            </div>
            <Link
              href="/explore?hiddenGem=true"
              className="px-4 py-2.5 rounded-xl bg-white text-[#1b4332] font-bold text-sm hover:bg-emerald-50 transition-colors"
            >
              Discover All Hidden Gems
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {hiddenGems.map((d) => (
              <Link
                key={d.id}
                href={`/destination/${d.id}`}
                className="bg-white/10 hover:bg-white/15 backdrop-blur border border-white/15 rounded-2xl p-4 flex gap-3.5 items-center transition-colors"
              >
                <img
                  src={d.images[0]?.url || "/images/hidden-waterfall.jpg"}
                  alt={d.title}
                  className="w-20 h-20 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs text-amber-300 font-semibold">{d.locationName}</div>
                  <div className="font-bold text-sm truncate">{d.title}</div>
                  <div className="text-xs text-emerald-100/80 line-clamp-2 mt-0.5">{d.subtitle}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Regional Map & Heatmap */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs uppercase tracking-widest font-bold text-[#0284c7]">
              OpenStreetMap • Visitor Density
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1b4332] dark:text-emerald-300">
              {t(lang, "interactiveMapTitle")}
            </h2>
          </div>
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0284c7] hover:underline"
          >
            <Compass className="w-4 h-4" />
            <span>Open Full Map Explorer</span>
          </Link>
        </div>

        <InteractiveMap
          markers={mapMarkers}
          height="420px"
          showHeatmapToggle
          defaultHeatmap={false}
          showDistrictsToggle
          defaultShowDistricts={true}
          districtCounts={districtCounts}
          onSelectDistrict={(dName) => router.push(`/explore?district=${encodeURIComponent(dName)}`)}
        />

        <div className="card-elevated rounded-2xl p-4 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-[#1b4332] dark:text-emerald-300">
            Jump to Any of Karnataka&apos;s 31 Districts
          </div>
          <div className="flex flex-wrap gap-1.5">
            {KARNATAKA_DISTRICTS.map((dist) => (
              <Link
                key={dist}
                href={`/explore?district=${encodeURIComponent(dist)}`}
                className="px-2.5 py-1 rounded-lg text-xs font-medium bg-[#f5efe6] dark:bg-slate-800 hover:bg-[#1b4332] hover:text-white transition-colors"
              >
                {dist} ({districtCounts[dist] ?? 0})
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Verified Local Marketplace & Homestays */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs uppercase tracking-widest font-bold text-[#2d6a4f] dark:text-emerald-400">
              Support Rural Livelihoods
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1b4332] dark:text-emerald-300">
              {t(lang, "localMarketplace")} & Verified Stays
            </h2>
          </div>
          <Link
            href="/businesses"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1b4332] dark:text-emerald-300 hover:underline"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Browse All Businesses</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {businesses.slice(0, 3).map((b) => (
            <Link
              key={b.id}
              href="/businesses"
              className="card-elevated rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="relative h-44">
                <img
                  src={b.coverImageUrl || "/images/local-artisan.jpg"}
                  alt={b.name}
                  className="w-full h-full object-cover"
                />
                {b.isVerified && (
                  <div className="absolute top-3 left-3">
                    <VerifiedBadge />
                  </div>
                )}
              </div>
              <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-semibold text-[#0284c7]">
                    {b.category.replace("_", " ")} • {b.locationName}
                  </div>
                  <h3 className="font-bold text-lg mt-0.5">{b.name}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2 mt-1">
                    {b.description}
                  </p>
                </div>
                {b.offersText && (
                  <div className="text-xs bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800 rounded-lg px-2.5 py-1.5 font-medium">
                    {b.offersText}
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Upcoming Cultural Festivals & Emergency Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card-elevated rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#0284c7]" />
              <h2 className="text-xl font-bold text-[#1b4332] dark:text-emerald-300">
                Upcoming Local Festivals & Eco-Drives
              </h2>
            </div>
            <Link href="/events" className="text-xs font-semibold text-[#0284c7] hover:underline">
              See Calendar →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {events.slice(0, 2).map((ev) => (
              <div
                key={ev.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-[#f5efe6]/50 dark:bg-slate-800/50"
              >
                <img
                  src={ev.imageUrl || "/images/cultural-festival.jpg"}
                  alt={ev.title}
                  className="h-32 w-full object-cover"
                />
                <div className="p-3.5 space-y-1">
                  <div className="text-[11px] font-bold text-[#0284c7] uppercase">
                    {ev.category} • {new Date(ev.startDate).toLocaleDateString()}
                  </div>
                  <div className="font-bold text-sm">{ev.title}</div>
                  <div className="text-xs text-slate-600 dark:text-slate-400">{ev.locationName}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-rose-950 text-rose-50 p-6 flex flex-col justify-between space-y-4 shadow-lg">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-rose-300 font-bold text-sm uppercase tracking-wider">
              <PhoneCall className="w-4 h-4" />
              <span>Traveler Safety</span>
            </div>
            <h3 className="text-xl font-bold">{t(lang, "emergencyTitle")}</h3>
            <p className="text-xs text-rose-200/90">
              Verified 24/7 emergency response numbers across Karnataka & Western Ghats tourism belts.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="bg-white/10 rounded-xl p-3">
              <div className="text-rose-200">National Emergency</div>
              <div className="text-lg font-extrabold">112</div>
            </div>
            <div className="bg-white/10 rounded-xl p-3">
              <div className="text-rose-200">Ambulance</div>
              <div className="text-lg font-extrabold">108</div>
            </div>
            <div className="bg-white/10 rounded-xl p-3">
              <div className="text-rose-200">Tourist Helpline</div>
              <div className="text-lg font-extrabold">1363</div>
            </div>
            <div className="bg-white/10 rounded-xl p-3">
              <div className="text-rose-200">Forest & Wildlife</div>
              <div className="text-lg font-extrabold">1926</div>
            </div>
          </div>
          <Link
            href="/contact"
            className="text-center py-2.5 rounded-xl bg-white text-rose-950 font-bold text-xs hover:bg-rose-100 transition-colors"
          >
            View All Safety Contacts & Report Info
          </Link>
        </div>
      </section>
    </div>
  );
}
