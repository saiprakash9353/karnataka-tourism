"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";

interface ModDest {
  id: string;
  title: string;
  locationName: string;
  category: string;
  status: string;
  isFeatured: boolean;
  submittedBy: { fullName: string; email: string };
}

interface ModEvent {
  id: string;
  title: string;
  category: string;
  locationName: string;
  status: string;
  organizer: { fullName: string };
}

export default function AdminDestinationsPage() {
  const [destinations, setDestinations] = useState<ModDest[]>([]);
  const [events, setEvents] = useState<ModEvent[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/moderation");
    if (res.ok) {
      const data = await res.json();
      setDestinations(data.destinations || []);
      setEvents(data.events || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const moderate = async (
    entityType: "DESTINATION" | "EVENT",
    entityId: string,
    decision: string
  ) => {
    setMsg(null);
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
      title="Destinations & Events Moderation"
      subtitle="Approve, reject, feature popular destinations, and moderate community festivals."
    >
      {msg && (
        <div className="text-xs font-semibold bg-emerald-50 text-emerald-700 p-3 rounded-xl">
          {msg}
        </div>
      )}

      <div className="space-y-4">
        <h2 className="font-bold text-lg">Destinations ({destinations.length})</h2>
        {destinations.map((d) => (
          <div
            key={d.id}
            className="card-elevated rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
          >
            <div>
              <div className="font-bold text-sm">
                {d.title}{" "}
                {d.isFeatured && (
                  <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px]">
                    FEATURED
                  </span>
                )}
              </div>
              <div className="text-slate-500">
                {d.locationName} • {d.category} • By {d.submittedBy.fullName} • Status:{" "}
                <strong>{d.status}</strong>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {d.status !== "APPROVED" && (
                <button
                  type="button"
                  onClick={() => moderate("DESTINATION", d.id, "APPROVE")}
                  className="px-3 py-1.5 rounded-lg bg-[#2d6a4f] text-white font-semibold cursor-pointer"
                >
                  Approve
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  moderate("DESTINATION", d.id, d.isFeatured ? "UNFEATURE" : "FEATURE")
                }
                className="px-3 py-1.5 rounded-lg bg-amber-500 text-white font-semibold cursor-pointer"
              >
                {d.isFeatured ? "Unfeature" : "Feature"}
              </button>
              {d.status !== "REJECTED" && (
                <button
                  type="button"
                  onClick={() => moderate("DESTINATION", d.id, "REJECT")}
                  className="px-3 py-1.5 rounded-lg border border-rose-300 text-rose-600 font-semibold cursor-pointer"
                >
                  Reject
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-4 pt-4">
        <h2 className="font-bold text-lg">Events & Announcements ({events.length})</h2>
        {events.map((ev) => (
          <div
            key={ev.id}
            className="card-elevated rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
          >
            <div>
              <div className="font-bold text-sm">{ev.title}</div>
              <div className="text-slate-500">
                {ev.category} • {ev.locationName} • By {ev.organizer.fullName} • Status:{" "}
                <strong>{ev.status}</strong>
              </div>
            </div>
            <div className="flex gap-2">
              {ev.status !== "APPROVED" && (
                <button
                  type="button"
                  onClick={() => moderate("EVENT", ev.id, "APPROVE")}
                  className="px-3 py-1.5 rounded-lg bg-[#2d6a4f] text-white font-semibold cursor-pointer"
                >
                  Approve
                </button>
              )}
              {ev.status !== "REJECTED" && (
                <button
                  type="button"
                  onClick={() => moderate("EVENT", ev.id, "REJECT")}
                  className="px-3 py-1.5 rounded-lg border border-rose-300 text-rose-600 font-semibold cursor-pointer"
                >
                  Reject
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
