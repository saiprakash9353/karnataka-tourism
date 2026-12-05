"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";

interface ModReport {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  details: string;
  status: string;
  createdAt: string;
  reporter: { fullName: string; email: string };
}

interface ModReview {
  id: string;
  rating: number;
  title: string;
  comment: string;
  status: string;
  author: { fullName: string };
  destination?: { title: string } | null;
  business?: { name: string } | null;
}

export default function AdminReportsPage() {
  const [reports, setReports] = useState<ModReport[]>([]);
  const [reviews, setReviews] = useState<ModReview[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/moderation");
    if (res.ok) {
      const data = await res.json();
      setReports(data.reports || []);
      setReviews(data.reviews || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const act = async (entityType: "REPORT" | "REVIEW", entityId: string, decision: string) => {
    const res = await fetch("/api/admin/moderation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entityType, entityId, decision }),
    });
    const data = await res.json();
    setMsg(data.message || data.error);
    load();
  };

  return (
    <AdminShell
      title="Reports, Feedback & Review Moderation"
      subtitle="Investigate flagged content, community feedback, and misleading reviews."
    >
      {msg && (
        <div className="text-xs font-semibold bg-emerald-50 text-emerald-700 p-3 rounded-xl">
          {msg}
        </div>
      )}

      <div className="space-y-4">
        <h2 className="font-bold text-lg">Reports & Feedback Queue ({reports.length})</h2>
        {reports.length === 0 ? (
          <div className="card-elevated rounded-2xl p-6 text-xs text-slate-500">
            No reports submitted yet.
          </div>
        ) : (
          reports.map((rep) => (
            <div
              key={rep.id}
              className="card-elevated rounded-2xl p-4 flex flex-wrap items-start justify-between gap-3 text-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold">
                    {rep.targetType}
                  </span>
                  <span className="font-bold text-sm">{rep.reason}</span>
                  <span className="text-[#0284c7] font-bold">({rep.status})</span>
                </div>
                <p className="text-slate-600 dark:text-slate-300">{rep.details}</p>
                <div className="text-slate-400">
                  By {rep.reporter.fullName} ({rep.reporter.email}) • Target ID: {rep.targetId}
                </div>
              </div>
              {rep.status === "OPEN" && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => act("REPORT", rep.id, "RESOLVE")}
                    className="px-3 py-1.5 rounded-lg bg-[#2d6a4f] text-white font-semibold cursor-pointer"
                  >
                    Resolve
                  </button>
                  <button
                    type="button"
                    onClick={() => act("REPORT", rep.id, "DISMISS")}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 font-semibold cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <div className="space-y-4 pt-4">
        <h2 className="font-bold text-lg">Submitted Reviews ({reviews.length})</h2>
        {reviews.map((rev) => (
          <div
            key={rev.id}
            className="card-elevated rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
          >
            <div>
              <div className="font-bold text-sm">
                {rev.title} ({rev.rating}★) — {rev.status}
              </div>
              <div className="text-slate-600 dark:text-slate-300">{rev.comment}</div>
              <div className="text-slate-400">
                By {rev.author.fullName} on {rev.destination?.title || rev.business?.name || "Guide"}
              </div>
            </div>
            <div className="flex gap-2">
              {rev.status !== "APPROVED" && (
                <button
                  type="button"
                  onClick={() => act("REVIEW", rev.id, "APPROVE")}
                  className="px-3 py-1 rounded-lg bg-[#2d6a4f] text-white font-semibold cursor-pointer"
                >
                  Approve
                </button>
              )}
              {rev.status !== "REMOVED" && (
                <button
                  type="button"
                  onClick={() => act("REVIEW", rev.id, "REMOVE")}
                  className="px-3 py-1 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
