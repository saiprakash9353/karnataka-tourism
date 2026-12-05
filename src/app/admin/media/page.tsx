"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";

interface ModMedia {
  id: string;
  originalName: string;
  mediaType: string;
  context: string;
  url: string;
  sizeBytes: number;
  status: string;
  uploader: { fullName: string; email: string };
}

export default function AdminMediaPage() {
  const [media, setMedia] = useState<ModMedia[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/moderation");
    if (res.ok) {
      const data = await res.json();
      setMedia(data.media || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const act = async (entityId: string, decision: string) => {
    const res = await fetch("/api/admin/moderation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entityType: "MEDIA", entityId, decision }),
    });
    const data = await res.json();
    setMsg(data.message || data.error);
    load();
  };

  return (
    <AdminShell
      title="Submitted Media Moderation"
      subtitle="Review explicitly uploaded photos and videos. Note: Administrators moderate platform uploads only and have zero access to private user devices."
    >
      {msg && (
        <div className="text-xs font-semibold bg-emerald-50 text-emerald-700 p-3 rounded-xl">
          {msg}
        </div>
      )}

      {media.length === 0 ? (
        <div className="card-elevated rounded-2xl p-8 text-center text-sm text-slate-500">
          No user-uploaded media files yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {media.map((m) => (
            <div key={m.id} className="card-elevated rounded-2xl overflow-hidden text-xs flex flex-col">
              {m.mediaType === "IMAGE" ? (
                <img src={m.url} alt={m.originalName} className="h-40 w-full object-cover" />
              ) : (
                <div className="h-40 bg-slate-900 text-white flex items-center justify-center font-bold">
                  {m.mediaType} ({Math.round(m.sizeBytes / 1024)} KB)
                </div>
              )}
              <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <div className="font-bold truncate">{m.originalName}</div>
                  <div className="text-slate-500">
                    {m.context} • By {m.uploader.fullName}
                  </div>
                  <div className="font-semibold text-[#0284c7] mt-1">Status: {m.status}</div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => act(m.id, "APPROVE")}
                    className="flex-1 py-1.5 rounded-lg bg-[#2d6a4f] text-white font-semibold cursor-pointer"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => act(m.id, "REMOVE")}
                    className="flex-1 py-1.5 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
