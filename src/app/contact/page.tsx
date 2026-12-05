"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, MessageSquare, PhoneCall, ShieldAlert } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function ContactPage() {
  const { user } = useApp();
  const [subject, setSubject] = useState("Platform Improvement Suggestion");
  const [details, setDetails] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    if (!user) {
      setError("Please sign in first to submit feedback or an improvement suggestion.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType: "FEEDBACK",
          targetId: "platform",
          reason: subject,
          details,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to send feedback.");
      } else {
        setStatusMsg("Thank you! Your feedback has been sent to the Community & Owner team.");
        setDetails("");
      }
    } catch {
      setError("Network error.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-[#1b4332] dark:text-emerald-300">
          Contact, Feedback & Emergency Info
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Suggest platform improvements, report safety concerns, or access verified emergency helplines.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <form onSubmit={handleSubmit} className="card-elevated rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-lg text-[#1b4332] dark:text-emerald-300">
            <MessageSquare className="w-5 h-5 text-[#0284c7]" />
            <span>Feedback & Suggestions</span>
          </div>

          <div>
            <label className="text-xs font-semibold block mb-1">Topic</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm"
            >
              <option>Platform Improvement Suggestion</option>
              <option>Destination Update Request</option>
              <option>Accessibility Enhancement</option>
              <option>Safety / Moderation Concern</option>
              <option>Community Partnership</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold block mb-1">Your Message</label>
            <textarea
              required
              rows={5}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Share ideas, local trail updates, or feedback..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm"
            />
          </div>

          {error && (
            <div className="text-xs text-rose-600 bg-rose-50 dark:bg-rose-950/40 p-3 rounded-xl">
              {error}{" "}
              {!user && (
                <Link href="/login" className="underline font-bold ml-1">
                  Sign in here
                </Link>
              )}
            </div>
          )}

          {statusMsg && (
            <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 p-3 rounded-xl">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-semibold text-sm cursor-pointer"
          >
            {submitting ? "Sending..." : "Submit Feedback"}
          </button>
        </form>

        <div className="space-y-4">
          <div className="rounded-2xl bg-rose-950 text-rose-50 p-6 space-y-4 shadow-lg">
            <div className="flex items-center gap-2 font-bold text-lg">
              <PhoneCall className="w-5 h-5 text-rose-300" />
              <span>Verified Emergency Helplines</span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-white/10 rounded-xl p-3">
                <div className="text-xs text-rose-200">Police / Universal</div>
                <div className="text-xl font-extrabold">112</div>
              </div>
              <div className="bg-white/10 rounded-xl p-3">
                <div className="text-xs text-rose-200">Medical Ambulance</div>
                <div className="text-xl font-extrabold">108</div>
              </div>
              <div className="bg-white/10 rounded-xl p-3">
                <div className="text-xs text-rose-200">Tourist Helpline</div>
                <div className="text-xl font-extrabold">1363</div>
              </div>
              <div className="bg-white/10 rounded-xl p-3">
                <div className="text-xs text-rose-200">Forest & Wildlife</div>
                <div className="text-xl font-extrabold">1926</div>
              </div>
            </div>
          </div>

          <div className="card-elevated rounded-2xl p-6 space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm text-[#1b4332] dark:text-emerald-300">
              <ShieldAlert className="w-4 h-4 text-[#0284c7]" />
              <span>Safety & Trail Advisory</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              During monsoon months (June–September), always check with verified local guides before entering forest waterfall trails, carry offline emergency numbers, and respect community sacred grove boundaries.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
