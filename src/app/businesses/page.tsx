"use client";

import React, { useEffect, useState } from "react";
import { Clock, MapPin, Phone, Search, ShoppingBag, Tag } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { VerifiedBadge } from "@/components/Badges";

interface MarketplaceItem {
  name: string;
  price: string;
  description: string;
}

interface BusinessItem {
  id: string;
  name: string;
  category: string;
  description: string;
  locationName: string;
  address: string;
  phone: string;
  openingHours: string;
  servicesOffered: string;
  marketplaceItems: string;
  offersText: string | null;
  coverImageUrl: string | null;
  isVerified: boolean;
}

export default function BusinessesPage() {
  const { user } = useApp();
  const [businesses, setBusinesses] = useState<BusinessItem[]>([]);
  const [category, setCategory] = useState("ALL");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const [bookingTarget, setBookingTarget] = useState<BusinessItem | null>(null);
  const [bookingDate, setBookingDate] = useState("");
  const [groupSize, setGroupSize] = useState(2);
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [bookingMsg, setBookingMsg] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== "ALL") params.set("category", category);
    if (q.trim()) params.set("q", q.trim());
    const res = await fetch(`/api/businesses?${params.toString()}`);
    const data = await res.json();
    setBusinesses(data.businesses || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  const sendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingTarget) return;
    setBookingMsg(null);
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessId: bookingTarget.id,
        bookingDate,
        groupSize,
        contactPhone: phone || user?.phone || "",
        notes,
      }),
    });
    const data = await res.json();
    setBookingMsg(data.message || data.error);
    if (res.ok) {
      setTimeout(() => {
        setBookingTarget(null);
        setBookingMsg(null);
      }, 1200);
    }
  };

  const categories = ["ALL", "HOMESTAY", "RESTAURANT", "MARKETPLACE", "LOCAL_SHOP", "ARTISAN", "ECO_LODGE"];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0284c7]">
          <ShoppingBag className="w-4 h-4" />
          <span>Local Hospitality & Artisan Marketplace</span>
        </div>
        <h1 className="text-3xl font-bold text-[#1b4332] dark:text-emerald-300">
          Verified Homestays, Local Kitchens & Craft Shops
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Connect directly with verified community-owned businesses and purchase authentic handmade goods.
        </p>
      </div>

      {/* Search & Categories */}
      <div className="glass-panel rounded-2xl p-4 space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="flex-1 flex items-center gap-2 bg-white dark:bg-slate-900 rounded-xl px-3.5 py-2.5 border border-slate-200 dark:border-slate-700">
            <Search className="w-4 h-4 text-[#2d6a4f]" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search homestays, coffee, bamboo crafts, restaurants..."
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#1b4332] hover:bg-[#2d6a4f] text-white text-sm font-semibold cursor-pointer"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                category === c
                  ? "bg-[#1b4332] text-white"
                  : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              }`}
            >
              {c.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <div key={i} className="h-80 rounded-2xl bg-white/50 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : businesses.length === 0 ? (
        <div className="card-elevated rounded-2xl p-10 text-center text-slate-500">
          No businesses matched your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {businesses.map((b) => {
            let items: MarketplaceItem[] = [];
            let services: string[] = [];
            try {
              items = JSON.parse(b.marketplaceItems || "[]");
              services = JSON.parse(b.servicesOffered || "[]");
            } catch {
              // ignore
            }
            return (
              <div key={b.id} className="card-elevated rounded-2xl overflow-hidden flex flex-col">
                <div className="relative h-52">
                  <img
                    src={b.coverImageUrl || "/images/eco-homestay.jpg"}
                    alt={b.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 flex gap-2">
                    {b.isVerified && <VerifiedBadge />}
                    <span className="px-2.5 py-0.5 rounded-full bg-black/60 text-white text-[11px] font-semibold">
                      {b.category.replace("_", " ")}
                    </span>
                  </div>
                </div>

                <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-xl font-bold">{b.name}</h2>
                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-[#0284c7]" />
                          <span>{b.address}</span>
                        </div>
                      </div>
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-300">{b.description}</p>

                    <div className="flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#2d6a4f]" />
                        {b.openingHours}
                      </span>
                      <span className="flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-[#0284c7]" />
                        {b.phone}
                      </span>
                    </div>

                    {services.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {services.map((s, idx) => (
                          <span
                            key={idx}
                            className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-[#1b4332] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    )}

                    {items.length > 0 && (
                      <div className="bg-[#f5efe6] dark:bg-slate-800/80 rounded-xl p-3 space-y-1.5">
                        <div className="text-xs font-bold text-[#1b4332] dark:text-emerald-300 flex items-center gap-1.5">
                          <Tag className="w-3.5 h-3.5" />
                          <span>Local Marketplace Products</span>
                        </div>
                        {items.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between text-xs border-t border-slate-200/70 dark:border-slate-700 pt-1.5"
                          >
                            <div>
                              <span className="font-semibold">{item.name}</span>
                              <span className="text-slate-500 ml-1.5">— {item.description}</span>
                            </div>
                            <span className="font-bold text-[#1b4332] dark:text-emerald-300 shrink-0 ml-2">
                              {item.price}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {b.offersText && (
                      <div className="text-xs bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2 text-amber-900 dark:text-amber-200 font-medium">
                        {b.offersText}
                      </div>
                    )}
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!user) return alert("Please sign in to contact or book local providers.");
                        setBookingTarget(b);
                      }}
                      className="w-full py-2.5 rounded-xl bg-[#1b4332] hover:bg-[#2d6a4f] text-white text-sm font-semibold cursor-pointer transition-colors"
                    >
                      Contact / Request Booking
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {bookingTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={sendInquiry}
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-bold text-lg">Inquiry: {bookingTarget.name}</h3>
            <div>
              <label className="text-xs font-semibold block mb-1">Preferred Visit Date</label>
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
                <label className="text-xs font-semibold block mb-1">Guests / Group Size</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={groupSize}
                  onChange={(e) => setGroupSize(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">Your Phone</label>
                <input
                  type="text"
                  required
                  value={phone || user?.phone || ""}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 ..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Room preferences, dietary needs, or marketplace items..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            />
            {bookingMsg && <div className="text-xs font-semibold text-emerald-600">{bookingMsg}</div>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBookingTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#1b4332] text-white text-sm font-semibold"
              >
                Send Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
