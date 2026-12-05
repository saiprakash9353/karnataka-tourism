"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface BizWithReviews {
  id: string;
  name: string;
  reviews: {
    id: string;
    rating: number;
    title: string;
    comment: string;
    ownerReply: string | null;
    author: { fullName: string };
  }[];
}

export default function BusinessReviewsPage() {
  const { user, loadingAuth, hasPerm } = useApp();
  const [businesses, setBusinesses] = useState<BizWithReviews[]>([]);
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/businesses?mine=true");
    if (res.ok) {
      const data = await res.json();
      setBusinesses(data.businesses || []);
    }
  };

  useEffect(() => {
    if (user && hasPerm("manage_businesses")) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const sendReply = async (reviewId: string) => {
    const text = replies[reviewId]?.trim();
    if (!text) return;
    const res = await fetch("/api/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewId, ownerReply: text }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(data.message);
      load();
    }
  };

  if (loadingAuth) return <div className="max-w-5xl mx-auto p-8">Loading reviews...</div>;
  if (!user || !hasPerm("manage_businesses")) {
    return (
      <div className="max-w-md mx-auto p-12 text-center">
        Business Owner permission required. <Link href="/login" className="underline text-[#0284c7]">Sign In</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1b4332] dark:text-emerald-300">
          Customer Reviews & Responses
        </h1>
        <Link href="/business/dashboard" className="text-xs font-semibold text-[#0284c7] hover:underline">
          ← Back to Dashboard
        </Link>
      </div>

      {msg && <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 p-3 rounded-xl">{msg}</div>}

      {businesses.map((b) => (
        <div key={b.id} className="card-elevated rounded-2xl p-6 space-y-4">
          <h2 className="font-bold text-lg">{b.name}</h2>
          {b.reviews.length === 0 ? (
            <p className="text-xs text-slate-500">No customer reviews yet.</p>
          ) : (
            <div className="space-y-3">
              {b.reviews.map((r) => (
                <div key={r.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-2 text-sm">
                  <div className="flex justify-between font-bold">
                    <span>{r.author.fullName} — {r.title}</span>
                    <span className="flex items-center gap-1 text-amber-600 text-xs">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      {r.rating}/5
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm">{r.comment}</p>
                  {r.ownerReply ? (
                    <div className="bg-emerald-50 dark:bg-emerald-950/40 rounded-lg p-2.5 text-xs">
                      <strong>Your Reply:</strong> {r.ownerReply}
                    </div>
                  ) : (
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={replies[r.id] || ""}
                        onChange={(e) => setReplies({ ...replies, [r.id]: e.target.value })}
                        placeholder="Write an official business response..."
                        className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => sendReply(r.id)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#1b4332] text-white text-xs font-semibold cursor-pointer"
                      >
                        Reply
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
