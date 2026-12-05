"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { VerifiedBadge } from "@/components/Badges";

interface ModGuide {
  id: string;
  locationName: string;
  hourlyRate: number;
  experienceYears: number;
  isVerified: boolean;
  verificationStatus: string;
  user: { fullName: string; email: string; phone: string };
}

export default function AdminGuidesPage() {
  const [guides, setGuides] = useState<ModGuide[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/moderation");
    if (res.ok) {
      const data = await res.json();
      setGuides(data.guides || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const act = async (entityId: string, decision: string) => {
    const res = await fetch("/api/admin/moderation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entityType: "GUIDE", entityId, decision }),
    });
    const data = await res.json();
    setMsg(data.message || data.error);
    load();
  };

  return (
    <AdminShell
      title="Tourism Guide Verification"
      subtitle="Verify community guides and grant official Verified Badges."
    >
      {msg && (
        <div className="text-xs font-semibold bg-emerald-50 text-emerald-700 p-3 rounded-xl">
          {msg}
        </div>
      )}

      <div className="space-y-3">
        {guides.map((g) => (
          <div
            key={g.id}
            className="card-elevated rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm">{g.user.fullName}</span>
                {g.isVerified && <VerifiedBadge label="Verified Guide" />}
              </div>
              <div className="text-slate-500">
                {g.user.email} • {g.locationName} • ₹{g.hourlyRate}/hr • {g.experienceYears} yrs • Status:{" "}
                <strong>{g.verificationStatus}</strong>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => act(g.id, "VERIFY")}
                className="px-3 py-1.5 rounded-lg bg-[#2d6a4f] text-white font-semibold cursor-pointer"
              >
                Verify & Approve
              </button>
              <button
                type="button"
                onClick={() => act(g.id, "REJECT")}
                className="px-3 py-1.5 rounded-lg border border-rose-300 text-rose-600 font-semibold cursor-pointer"
              >
                Reject
              </button>
            </div>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
