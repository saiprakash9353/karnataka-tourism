"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, Plus, Trash2 } from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface TripStop {
  day: number;
  place: string;
  activity: string;
  time?: string;
}

interface TravelPlan {
  id: string;
  title: string;
  description: string | null;
  startDate: string;
  endDate: string;
  budgetEstimate: number;
  itemsJson: string;
}

interface BookingItem {
  id: string;
  bookingDate: string;
  groupSize: number;
  status: string;
  guide?: { user: { fullName: string } } | null;
  business?: { name: string; locationName: string } | null;
}

export default function MyTripsPage() {
  const { user, loadingAuth } = useApp();
  const [plans, setPlans] = useState<TravelPlan[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [budget, setBudget] = useState(5000);
  const [stopPlace, setStopPlace] = useState("");
  const [stopActivity, setStopActivity] = useState("");
  const [stops, setStops] = useState<TripStop[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const [pRes, bRes] = await Promise.all([
      fetch("/api/travel-plans"),
      fetch("/api/bookings"),
    ]);
    if (pRes.ok) {
      const pd = await pRes.json();
      setPlans(pd.plans || []);
    }
    if (bRes.ok) {
      const bd = await bRes.json();
      setBookings(bd.myBookings || []);
    }
  };

  useEffect(() => {
    if (user) load();
  }, [user]);

  const addStop = () => {
    if (!stopPlace.trim() || !stopActivity.trim()) return;
    setStops((prev) => [
      ...prev,
      { day: prev.length + 1, place: stopPlace.trim(), activity: stopActivity.trim() },
    ]);
    setStopPlace("");
    setStopActivity("");
  };

  const createPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/travel-plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        startDate,
        endDate,
        budgetEstimate: budget,
        items: stops,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setTitle("");
      setStops([]);
      setMsg("Travel plan saved!");
      load();
    } else {
      setMsg(data.error);
    }
  };

  const deletePlan = async (id: string) => {
    await fetch(`/api/travel-plans?id=${id}`, { method: "DELETE" });
    load();
  };

  if (loadingAuth) return <div className="max-w-5xl mx-auto p-8">Loading trips...</div>;
  if (!user) {
    return (
      <div className="max-w-md mx-auto p-12 text-center space-y-3">
        <p>Sign in to organize trips with the Smart Travel Planner.</p>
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
          <Calendar className="w-4 h-4" />
          <span>Smart Travel Planner</span>
        </div>
        <h1 className="text-3xl font-bold text-[#1b4332] dark:text-emerald-300">
          My Trips & Bookings
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Trip Builder */}
        <form onSubmit={createPlan} className="card-elevated rounded-2xl p-6 space-y-4 h-fit">
          <h2 className="font-bold text-lg">Create New Itinerary</h2>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Trip title (e.g. Weekend in Agumbe)"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] font-semibold">Start Date</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold">End Date</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="text-[11px] font-semibold">Estimated Budget (₹)</label>
            <input
              type="number"
              min={0}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>

          <div className="bg-[#f5efe6] dark:bg-slate-800/80 rounded-xl p-3 space-y-2">
            <div className="text-xs font-bold">Add Itinerary Stops</div>
            <input
              type="text"
              value={stopPlace}
              onChange={(e) => setStopPlace(e.target.value)}
              placeholder="Destination or homestay"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              value={stopActivity}
              onChange={(e) => setStopActivity(e.target.value)}
              placeholder="Planned activity"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={addStop}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284c7] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Stop ({stops.length})</span>
            </button>
          </div>

          {msg && <div className="text-xs font-semibold text-emerald-600">{msg}</div>}
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-semibold text-sm cursor-pointer"
          >
            Save Travel Plan
          </button>
        </form>

        {/* Saved Plans & Bookings */}
        <div className="lg:col-span-2 space-y-6">
          <div className="space-y-4">
            <h2 className="font-bold text-xl">Saved Travel Plans ({plans.length})</h2>
            {plans.length === 0 ? (
              <div className="card-elevated rounded-2xl p-6 text-sm text-slate-500">
                No travel plans yet. Use the planner on the left to build one!
              </div>
            ) : (
              plans.map((p) => {
                let items: TripStop[] = [];
                try {
                  items = JSON.parse(p.itemsJson || "[]");
                } catch {
                  // ignore
                }
                return (
                  <div key={p.id} className="card-elevated rounded-2xl p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-lg">{p.title}</h3>
                        <div className="text-xs text-slate-500">
                          {new Date(p.startDate).toLocaleDateString()} –{" "}
                          {new Date(p.endDate).toLocaleDateString()} • Est. Budget: ₹{p.budgetEstimate}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deletePlan(p.id)}
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {items.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                        {items.map((st, idx) => (
                          <div key={idx} className="text-xs flex gap-2">
                            <span className="font-bold text-[#0284c7] shrink-0">Day {st.day}:</span>
                            <span>
                              <strong>{st.place}</strong> — {st.activity}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="space-y-3">
            <h2 className="font-bold text-xl">My Guide & Homestay Bookings ({bookings.length})</h2>
            {bookings.length === 0 ? (
              <div className="card-elevated rounded-2xl p-6 text-sm text-slate-500">
                No booking requests sent yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {bookings.map((bk) => (
                  <div key={bk.id} className="card-elevated rounded-2xl p-4 text-xs space-y-1.5">
                    <div className="flex justify-between font-bold">
                      <span>{bk.guide ? `Guide: ${bk.guide.user.fullName}` : bk.business?.name}</span>
                      <span className="text-[#0284c7]">{bk.status}</span>
                    </div>
                    <div className="text-slate-500">
                      Date: {new Date(bk.bookingDate).toLocaleDateString()} • Group: {bk.groupSize}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
