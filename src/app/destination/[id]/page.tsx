"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Accessibility,
  AlertTriangle,
  BedDouble,
  Bus,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Heart,
  Landmark,
  MapPin,
  Navigation,
  PhoneCall,
  ShieldAlert,
  Star,
  Ticket,
  Utensils,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { EcoBadge, HiddenGemBadge, VerifiedBadge } from "@/components/Badges";
import { InteractiveMap } from "@/components/InteractiveMap";
import { QrCodeCard } from "@/components/QrCodeCard";
import { getCategoryLabel } from "@/lib/karnataka";

interface DestinationDetail {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  historicalImportance: string;
  category: string;
  locationName: string;
  taluk: string;
  district: string;
  state: string;
  address: string;
  latitude: number;
  longitude: number;
  bestTimeToVisit: string;
  recommendedDuration: string;
  tripType: string;
  budgetTier: string;
  entryFee: string;
  openingHours: string;
  nearbyAttractions: string;
  accommodationOptions: string;
  localFoodRecommendations: string;
  transportationInfo: string;
  safetyInstructions: string;
  accessibilityInfo: string;
  emergencyInfo: string;
  officialSourceName: string;
  officialSourceUrl: string;
  googleMapsUrl: string;
  lastVerifiedAt: string;
  ecoRating: number;
  isHiddenGem: boolean;
  isEcoCertified: boolean;
  isFamilyFriendly: boolean;
  isAdventure: boolean;
  popularityScore: number;
  ratingAvg: number | null;
  submittedBy: { id: string; fullName: string; contributionScore: number };
  images: { id: string; url: string; caption: string | null; mediaType: string }[];
  reviews: {
    id: string;
    rating: number;
    title: string;
    comment: string;
    createdAt: string;
    author: { fullName: string };
  }[];
  events: { id: string; title: string; startDate: string; locationName: string }[];
}

export default function DestinationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, hasPerm } = useApp();
  const [dest, setDest] = useState<DestinationDetail | null>(null);
  const [nearbyDestinations, setNearbyDestinations] = useState<
    { id: string; title: string; district: string; distanceKm: number; images: { url: string }[] }[]
  >([]);
  const [nearbyBiz, setNearbyBiz] = useState<
    { id: string; name: string; category: string; locationName: string; isVerified: boolean }[]
  >([]);
  const [nearbyGuides, setNearbyGuides] = useState<
    { id: string; locationName: string; hourlyRate: number; user: { fullName: string } }[]
  >([]);
  const [isFavourited, setIsFavourited] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [rating, setRating] = useState(5);
  const [revTitle, setRevTitle] = useState("");
  const [revComment, setRevComment] = useState("");
  const [revMsg, setRevMsg] = useState<string | null>(null);

  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState("Incorrect information");
  const [reportDetails, setReportDetails] = useState("");
  const [reportMsg, setReportMsg] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/destinations/${id}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Destination not found.");
      } else {
        setDest(data.destination);
        setNearbyDestinations(data.nearbyDestinations || []);
        setNearbyBiz(data.nearbyBusinesses || []);
        setNearbyGuides(data.nearbyGuides || []);
        setIsFavourited(Boolean(data.isFavourited));
      }
    } catch {
      setError("Failed to load destination.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const toggleFavourite = async () => {
    if (!user) return alert("Please sign in to save favourites.");
    const res = await fetch("/api/favourites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ destinationId: dest?.id }),
    });
    const data = await res.json();
    if (res.ok) setIsFavourited(data.saved);
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevMsg(null);
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        destinationId: dest?.id,
        rating,
        title: revTitle,
        comment: revComment,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setRevTitle("");
      setRevComment("");
      setRevMsg("Review published!");
      loadData();
    } else {
      setRevMsg(data.error || "Could not submit review.");
    }
  };

  const submitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetType: "DESTINATION",
        targetId: dest?.id,
        reason: reportReason,
        details: reportDetails,
      }),
    });
    const data = await res.json();
    setReportMsg(data.message || data.error);
    if (res.ok) {
      setReportDetails("");
      setTimeout(() => setShowReport(false), 1200);
    }
  };

  if (loading) {
    return <div className="max-w-6xl mx-auto p-8 text-center">Loading destination...</div>;
  }

  if (error || !dest) {
    return (
      <div className="max-w-3xl mx-auto p-12 text-center space-y-3">
        <h1 className="text-2xl font-bold text-rose-600">{error || "Destination not found"}</h1>
        <Link href="/destinations" className="text-sm font-semibold text-[#0284c7] underline">
          Back to Destinations
        </Link>
      </div>
    );
  }

  const gmapsUrl =
    dest.googleMapsUrl ||
    `https://www.google.com/maps/search/?api=1&query=${dest.latitude},${dest.longitude}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header & Gallery */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {dest.isEcoCertified && <EcoBadge />}
              {dest.isHiddenGem && <HiddenGemBadge />}
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800">
                {getCategoryLabel(dest.category)}
              </span>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-200">
                {dest.tripType.replace("_", " ")} • {dest.budgetTier}
              </span>
              {dest.ratingAvg !== null && (
                <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  {dest.ratingAvg}/5 ({dest.reviews.length})
                </span>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#1b4332] dark:text-emerald-300">
              {dest.title}
            </h1>
            <p className="text-slate-600 dark:text-slate-300 flex items-center gap-1.5 text-sm">
              <MapPin className="w-4 h-4 text-[#0284c7]" />
              <span>
                {dest.address || `${dest.locationName}, ${dest.taluk} Taluk, ${dest.district} District, ${dest.state}`}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={toggleFavourite}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold border cursor-pointer transition-colors ${
                isFavourited
                  ? "bg-rose-600 text-white border-rose-600"
                  : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700"
              }`}
            >
              <Heart className={`w-4 h-4 ${isFavourited ? "fill-white" : ""}`} />
              <span>{isFavourited ? "Saved" : "Save Favourite"}</span>
            </button>

            <a
              href={gmapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0284c7] hover:bg-sky-700 text-white text-sm font-semibold"
            >
              <Navigation className="w-4 h-4" />
              <span>Google Maps Navigation</span>
            </a>

            {user && (
              <button
                type="button"
                onClick={() => setShowReport(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-rose-300 text-rose-600 text-sm font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Report Info</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 rounded-2xl overflow-hidden h-[320px] sm:h-[400px] border border-slate-200 dark:border-slate-800">
            <img
              src={dest.images[0]?.url || "/images/hero-valley.jpg"}
              alt={dest.title}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="space-y-4">
            <QrCodeCard
              destinationId={dest.id}
              title={dest.title}
              locationName={`${dest.taluk}, ${dest.district}`}
            />
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="card-elevated rounded-2xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-[#1b4332] dark:text-emerald-300">
              Overview & Historical / Cultural Importance
            </h2>
            <p className="text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
              {dest.description}
            </p>
            {dest.historicalImportance && (
              <div className="bg-[#f5efe6] dark:bg-slate-800/80 rounded-xl p-4 text-sm space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-[#1b4332] dark:text-emerald-300">
                  <Landmark className="w-4 h-4 text-[#0284c7]" />
                  <span>Historical & Cultural Significance</span>
                </div>
                <p className="text-slate-600 dark:text-slate-300">{dest.historicalImportance}</p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              <div className="bg-[#f5efe6] dark:bg-slate-800 rounded-xl p-3.5 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-[#1b4332] dark:text-emerald-300">
                  <Calendar className="w-4 h-4" />
                  <span>Best Season</span>
                </div>
                <div>{dest.bestTimeToVisit}</div>
              </div>
              <div className="bg-[#f5efe6] dark:bg-slate-800 rounded-xl p-3.5 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-[#1b4332] dark:text-emerald-300">
                  <Clock className="w-4 h-4" />
                  <span>Hours & Duration</span>
                </div>
                <div>{dest.openingHours}</div>
                <div className="text-slate-500">Recommended: {dest.recommendedDuration}</div>
              </div>
              <div className="bg-[#f5efe6] dark:bg-slate-800 rounded-xl p-3.5 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-[#1b4332] dark:text-emerald-300">
                  <Ticket className="w-4 h-4" />
                  <span>Entry Fee</span>
                </div>
                <div>{dest.entryFee}</div>
              </div>
              <div className="bg-[#f5efe6] dark:bg-slate-800 rounded-xl p-3.5 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-[#1b4332] dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Verified Record</span>
                </div>
                <div>{new Date(dest.lastVerifiedAt).toLocaleDateString()}</div>
                <a
                  href={dest.officialSourceUrl || "https://karnatakatourism.org"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#0284c7] underline font-semibold"
                >
                  <span>{dest.officialSourceName}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>

          {/* Local Logistics: Stay, Food, Transport, Nearby */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="card-elevated rounded-2xl p-5 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm text-[#1b4332] dark:text-emerald-300">
                <BedDouble className="w-4 h-4 text-[#0284c7]" />
                <span>Accommodation Options</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {dest.accommodationOptions || "Local homestays and KSTDC lodges nearby."}
              </p>
            </div>

            <div className="card-elevated rounded-2xl p-5 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm text-[#1b4332] dark:text-emerald-300">
                <Utensils className="w-4 h-4 text-[#0284c7]" />
                <span>Local Food Recommendations</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {dest.localFoodRecommendations || "Traditional Karnataka local cuisine."}
              </p>
            </div>

            <div className="card-elevated rounded-2xl p-5 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm text-[#1b4332] dark:text-emerald-300">
                <Bus className="w-4 h-4 text-[#0284c7]" />
                <span>Transportation & Reachability</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {dest.transportationInfo || "Accessible by KSRTC buses and district roads."}
              </p>
            </div>

            <div className="card-elevated rounded-2xl p-5 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm text-[#1b4332] dark:text-emerald-300">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <span>Safety Instructions</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {dest.safetyInstructions || "Follow local signage and eco-stewardship guidelines."}
              </p>
            </div>
          </div>

          {/* Accessibility & Emergency */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="card-elevated rounded-2xl p-5 space-y-2">
              <div className="flex items-center gap-2 font-bold text-[#0284c7] text-sm">
                <Accessibility className="w-5 h-5" />
                <span>Accessibility Information</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">{dest.accessibilityInfo}</p>
            </div>
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 p-5 space-y-2">
              <div className="flex items-center gap-2 font-bold text-rose-700 dark:text-rose-300 text-sm">
                <PhoneCall className="w-5 h-5" />
                <span>Verified Emergency Contacts</span>
              </div>
              <p className="text-sm text-rose-900 dark:text-rose-100">{dest.emergencyInfo}</p>
            </div>
          </div>

          {/* Interactive Map */}
          <InteractiveMap
            markers={[
              {
                id: dest.id,
                title: dest.title,
                subtitle: `${dest.taluk}, ${dest.district}`,
                latitude: dest.latitude,
                longitude: dest.longitude,
                popularityScore: dest.popularityScore,
                googleMapsUrl: gmapsUrl,
              },
            ]}
            center={[dest.latitude, dest.longitude]}
            zoom={12}
            height="320px"
            showHeatmapToggle={false}
            showDistrictsToggle={false}
          />

          {/* Reviews */}
          <div className="card-elevated rounded-2xl p-6 space-y-5">
            <h2 className="text-xl font-bold text-[#1b4332] dark:text-emerald-300">
              Genuine Traveler Reviews ({dest.reviews.length})
            </h2>

            {user && hasPerm("publish_reviews") ? (
              <form
                onSubmit={submitReview}
                className="bg-[#f5efe6]/70 dark:bg-slate-800/70 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-center gap-3">
                  <label className="text-xs font-bold">Rating:</label>
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-sm"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} ★
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  required
                  value={revTitle}
                  onChange={(e) => setRevTitle(e.target.value)}
                  placeholder="Review headline..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                />
                <textarea
                  required
                  rows={3}
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="Share your genuine experience, trail conditions, or local tips..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                />
                <div className="flex items-center justify-between">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#1b4332] hover:bg-[#2d6a4f] text-white text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    Post Review
                  </button>
                  {revMsg && <span className="text-xs font-semibold text-emerald-700">{revMsg}</span>}
                </div>
              </form>
            ) : (
              <p className="text-xs text-slate-500">
                <Link href="/login" className="text-[#0284c7] underline font-semibold">
                  Sign in
                </Link>{" "}
                with review permissions to share your genuine rating.
              </p>
            )}

            {dest.reviews.length === 0 ? (
              <p className="text-xs text-slate-500">
                No traveler reviews posted yet. Be the first to share a verified visit review!
              </p>
            ) : (
              <div className="space-y-3">
                {dest.reviews.map((r) => (
                  <div
                    key={r.id}
                    className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm">{r.author.fullName}</span>
                      <span className="flex items-center gap-1 text-xs font-bold text-amber-600">
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        {r.rating}/5
                      </span>
                    </div>
                    <div className="font-semibold text-sm">{r.title}</div>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar: Nearby Destinations, Local Providers & Guides */}
        <aside className="space-y-6">
          {dest.nearbyAttractions && (
            <div className="card-elevated rounded-2xl p-5 space-y-2">
              <h3 className="font-bold text-base text-[#1b4332] dark:text-emerald-300">
                Nearby Attractions Mentioned
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">{dest.nearbyAttractions}</p>
            </div>
          )}

          <div className="card-elevated rounded-2xl p-5 space-y-3">
            <h3 className="font-bold text-base text-[#1b4332] dark:text-emerald-300">
              Nearest Verified Places in Database
            </h3>
            <div className="space-y-2.5">
              {nearbyDestinations.map((nd) => (
                <Link
                  key={nd.id}
                  href={`/destination/${nd.id}`}
                  className="flex items-center gap-3 p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-emerald-50/50 dark:hover:bg-slate-800/60"
                >
                  <img
                    src={nd.images[0]?.url || "/images/forest-trail.jpg"}
                    alt={nd.title}
                    className="w-12 h-12 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-semibold text-xs truncate">{nd.title}</div>
                    <div className="text-[11px] text-slate-500">
                      {nd.district} • {nd.distanceKm} km away
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="card-elevated rounded-2xl p-5 space-y-4">
            <h3 className="font-bold text-base text-[#1b4332] dark:text-emerald-300">
              Verified Local Stays & Shops
            </h3>
            <div className="space-y-3">
              {nearbyBiz.map((b) => (
                <Link
                  key={b.id}
                  href="/businesses"
                  className="block p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-emerald-50/50 dark:hover:bg-slate-800/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm">{b.name}</span>
                    {b.isVerified && <VerifiedBadge label="Verified" />}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {b.category} • {b.locationName}
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="card-elevated rounded-2xl p-5 space-y-4">
            <h3 className="font-bold text-base text-[#1b4332] dark:text-emerald-300">
              Verified Karnataka Guides
            </h3>
            <div className="space-y-3">
              {nearbyGuides.map((g) => (
                <Link
                  key={g.id}
                  href="/guides"
                  className="block p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-sky-50/50 dark:hover:bg-slate-800/60"
                >
                  <div className="font-semibold text-sm">{g.user.fullName}</div>
                  <div className="text-xs text-slate-500">
                    {g.locationName} • ₹{g.hourlyRate}/hr
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <Link
            href="/my-trips"
            className="block text-center py-3 rounded-xl bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-semibold text-sm shadow-md"
          >
            + Add to Smart Travel Plan
          </Link>
        </aside>
      </div>

      {showReport && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={submitReport}
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-bold text-lg">Report Destination Information</h3>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            >
              <option>Incorrect information</option>
              <option>Fake destination</option>
              <option>Inappropriate images</option>
              <option>Safety concern / Trail closed</option>
              <option>Spam</option>
            </select>
            <textarea
              required
              rows={3}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Explain what needs correction or moderation..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            />
            {reportMsg && <div className="text-xs font-semibold text-emerald-600">{reportMsg}</div>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowReport(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
