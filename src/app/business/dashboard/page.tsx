"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Briefcase, Eye, MessageSquare, ShoppingBag, Star } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { VerifiedBadge } from "@/components/Badges";

interface BizOverview {
  id: string;
  name: string;
  category: string;
  locationName: string;
  viewCount: number;
  isVerified: boolean;
  status: string;
  reviews: { id: string; rating: number }[];
  bookings: { id: string; status: string; groupSize: number; bookingDate: string; tourist: { fullName: string } }[];
}

export default function BusinessDashboardPage() {
  const { user, loadingAuth, hasPerm } = useApp();
  const [businesses, setBusinesses] = useState<BizOverview[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/businesses?mine=true");
    if (res.ok) {
      const data = await res.json();
      setBusinesses(data.businesses || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user && hasPerm("manage_businesses")) load();
    else setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const updateBooking = async (bookingId: string, status: "CONFIRMED" | "DECLINED") => {
    await fetch("/api/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId, status }),
    });
    load();
  };

  if (loadingAuth || loading) return <div className="max-w-6xl mx-auto p-8">Loading Business Dashboard...</div>;
  if (!user || !hasPerm("manage_businesses")) {
    return (
      <div className="max-w-xl mx-auto p-12 text-center space-y-3">
        <h1 className="text-2xl font-bold text-rose-600">Business Owner Access Required</h1>
        <p className="text-sm text-slate-500">
          Sign in with a Local Business Owner account (or request <code>manage_businesses</code> permission).
        </p>
        <Link href="/login" className="text-[#0284c7] underline font-semibold text-sm">
          Sign In
        </Link>
      </div>
    );
  }

  const totalViews = businesses.reduce((s, b) => s + b.viewCount, 0);
  const totalReviews = businesses.reduce((s, b) => s + b.reviews.length, 0);
  const allBookings = businesses.flatMap((b) => b.bookings);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[#0284c7]">
            Local Business Partner Portal
          </div>
          <h1 className="text-3xl font-bold text-[#1b4332] dark:text-emerald-300">
            Business Engagement Dashboard
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/business/profile" className="px-4 py-2 rounded-xl bg-[#1b4332] text-white text-xs sm:text-sm font-semibold">
            Register / Profile & Docs
          </Link>
          <Link href="/business/manage" className="px-4 py-2 rounded-xl bg-[#0284c7] text-white text-xs sm:text-sm font-semibold">
            Services, Offers & Gallery
          </Link>
          <Link href="/business/reviews" className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold">
            Customer Reviews
          </Link>
        </div>
      </div>

      {/* Analytics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card-elevated rounded-2xl p-5 space-y-1">
          <Briefcase className="w-5 h-5 text-[#2d6a4f]" />
          <div className="text-2xl font-extrabold">{businesses.length}</div>
          <div className="text-xs text-slate-500">My Businesses</div>
        </div>
        <div className="card-elevated rounded-2xl p-5 space-y-1">
          <Eye className="w-5 h-5 text-[#0284c7]" />
          <div className="text-2xl font-extrabold">{totalViews}</div>
          <div className="text-xs text-slate-500">Profile Views</div>
        </div>
        <div className="card-elevated rounded-2xl p-5 space-y-1">
          <ShoppingBag className="w-5 h-5 text-amber-500" />
          <div className="text-2xl font-extrabold">{allBookings.length}</div>
          <div className="text-xs text-slate-500">Inquiries & Bookings</div>
        </div>
        <div className="card-elevated rounded-2xl p-5 space-y-1">
          <Star className="w-5 h-5 text-rose-500" />
          <div className="text-2xl font-extrabold">{totalReviews}</div>
          <div className="text-xs text-slate-500">Customer Reviews</div>
        </div>
      </div>

      {/* My Businesses List */}
      <div className="card-elevated rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold">Your Registered Businesses</h2>
        {businesses.length === 0 ? (
          <div className="text-sm text-slate-500 space-y-2">
            <p>You haven&apos;t registered a local business yet.</p>
            <Link href="/business/profile" className="inline-block px-4 py-2 rounded-xl bg-[#1b4332] text-white text-xs font-semibold">
              Register Your Business Now
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {businesses.map((b) => (
              <div key={b.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-base">{b.name}</div>
                  {b.isVerified ? (
                    <VerifiedBadge />
                  ) : (
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-semibold">
                      {b.status}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500">
                  {b.category} • {b.locationName} • {b.viewCount} views
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Incoming Bookings */}
      <div className="card-elevated rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 font-bold text-lg">
          <MessageSquare className="w-5 h-5 text-[#0284c7]" />
          <span>Customer Inquiries & Bookings ({allBookings.length})</span>
        </div>
        {allBookings.length === 0 ? (
          <p className="text-xs text-slate-500">No inquiries received yet.</p>
        ) : (
          <div className="space-y-3">
            {allBookings.map((bk) => (
              <div key={bk.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-sm">{bk.tourist.fullName} ({bk.groupSize} guests)</div>
                  <div className="text-slate-500">Date: {new Date(bk.bookingDate).toLocaleDateString()} • Status: <strong>{bk.status}</strong></div>
                </div>
                {bk.status === "PENDING" && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => updateBooking(bk.id, "CONFIRMED")}
                      className="px-3 py-1.5 rounded-lg bg-[#2d6a4f] text-white font-semibold cursor-pointer"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => updateBooking(bk.id, "DECLINED")}
                      className="px-3 py-1.5 rounded-lg border border-rose-300 text-rose-600 font-semibold cursor-pointer"
                    >
                      Decline
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
