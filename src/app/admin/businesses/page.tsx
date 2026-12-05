"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { VerifiedBadge } from "@/components/Badges";

interface ModBiz {
  id: string;
  name: string;
  category: string;
  locationName: string;
  status: string;
  isVerified: boolean;
  owner: { fullName: string; email: string };
  documents: { id: string; title: string; fileUrl: string; status: string }[];
}

export default function AdminBusinessesPage() {
  const [businesses, setBusinesses] = useState<ModBiz[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/moderation");
    if (res.ok) {
      const data = await res.json();
      setBusinesses(data.businesses || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const act = async (entityType: "BUSINESS" | "BUSINESS_DOC", entityId: string, decision: string) => {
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
      title="Local Business Verification & Moderation"
      subtitle="Verify business registration documents, grant Verified Badges, and approve or reject listings."
    >
      {msg && (
        <div className="text-xs font-semibold bg-emerald-50 text-emerald-700 p-3 rounded-xl">
          {msg}
        </div>
      )}

      <div className="space-y-4">
        {businesses.map((b) => (
          <div key={b.id} className="card-elevated rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-base">{b.name}</span>
                  {b.isVerified && <VerifiedBadge />}
                </div>
                <div className="text-slate-500">
                  {b.category} • {b.locationName} • Owner: {b.owner.fullName} ({b.owner.email}) • Status:{" "}
                  <strong>{b.status}</strong>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => act("BUSINESS", b.id, "APPROVE")}
                  className="px-3 py-1.5 rounded-lg bg-[#2d6a4f] text-white font-semibold cursor-pointer"
                >
                  Approve & Verify
                </button>
                <button
                  type="button"
                  onClick={() => act("BUSINESS", b.id, "REJECT")}
                  className="px-3 py-1.5 rounded-lg border border-rose-300 text-rose-600 font-semibold cursor-pointer"
                >
                  Reject
                </button>
              </div>
            </div>

            {b.documents.length > 0 && (
              <div className="bg-[#f5efe6] dark:bg-slate-800/70 rounded-xl p-3 space-y-1.5">
                <div className="font-bold">Submitted Verification Documents</div>
                {b.documents.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between">
                    <a
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#0284c7] underline"
                    >
                      {doc.title} ({doc.status})
                    </a>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => act("BUSINESS_DOC", doc.id, "APPROVE")}
                        className="text-emerald-700 font-semibold cursor-pointer"
                      >
                        Verify Doc
                      </button>
                      <button
                        type="button"
                        onClick={() => act("BUSINESS_DOC", doc.id, "REJECT")}
                        className="text-rose-600 font-semibold cursor-pointer"
                      >
                        Reject Doc
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
