"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, MapPin, Trash2 } from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface FavItem {
  id: string;
  destination: {
    id: string;
    title: string;
    subtitle: string;
    locationName: string;
    category: string;
    images: { url: string }[];
  };
}

export default function FavouritesPage() {
  const { user, loadingAuth } = useApp();
  const [favourites, setFavourites] = useState<FavItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/favourites");
    if (res.ok) {
      const data = await res.json();
      setFavourites(data.favourites || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user) load();
    else setLoading(false);
  }, [user]);

  const removeFav = async (destinationId: string) => {
    await fetch("/api/favourites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ destinationId }),
    });
    load();
  };

  if (loadingAuth || loading) return <div className="max-w-5xl mx-auto p-8">Loading favourites...</div>;
  if (!user) {
    return (
      <div className="max-w-md mx-auto p-12 text-center space-y-3">
        <p>Sign in to view your saved destinations.</p>
        <Link href="/login" className="text-[#0284c7] underline font-semibold">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center gap-2">
        <Heart className="w-6 h-6 text-rose-500 fill-rose-500" />
        <h1 className="text-3xl font-bold text-[#1b4332] dark:text-emerald-300">
          Saved Favourite Destinations
        </h1>
      </div>

      {favourites.length === 0 ? (
        <div className="card-elevated rounded-2xl p-10 text-center space-y-3">
          <p className="text-slate-500">You have not saved any destinations yet.</p>
          <Link
            href="/explore"
            className="inline-block px-5 py-2.5 rounded-xl bg-[#1b4332] text-white text-sm font-semibold"
          >
            Explore Destinations
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {favourites.map((f) => (
            <div key={f.id} className="card-elevated rounded-2xl overflow-hidden flex flex-col">
              <Link href={`/destination/${f.destination.id}`}>
                <img
                  src={f.destination.images[0]?.url || "/images/forest-trail.jpg"}
                  alt={f.destination.title}
                  className="h-44 w-full object-cover"
                />
              </Link>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="text-xs text-[#0284c7] font-semibold flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {f.destination.locationName}
                  </div>
                  <Link href={`/destination/${f.destination.id}`} className="font-bold text-base block mt-1">
                    {f.destination.title}
                  </Link>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-1">{f.destination.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeFav(f.destination.id)}
                  className="inline-flex items-center gap-1 text-xs text-rose-600 font-semibold hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
