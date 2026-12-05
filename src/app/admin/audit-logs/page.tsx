"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";

interface AuditEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  severity: "INFO" | "WARNING" | "CRITICAL";
  ipAddress: string | null;
  detailsJson: string | null;
  createdAt: string;
  actor: { fullName: string; email: string } | null;
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [severity, setSeverity] = useState("");

  const load = async () => {
    const params = new URLSearchParams();
    if (severity) params.set("severity", severity);
    const res = await fetch(`/api/admin/audit-logs?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setLogs(data.logs || []);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [severity]);

  return (
    <AdminShell
      title="Security & Activity Audit Logs"
      subtitle="Immutable trail of authentication, role assignments, permission changes, moderation, and security events."
    >
      <div className="flex gap-2">
        {["", "INFO", "WARNING", "CRITICAL"].map((sev) => (
          <button
            key={sev || "ALL"}
            type="button"
            onClick={() => setSeverity(sev)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
              severity === sev
                ? "bg-[#111827] text-white"
                : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            }`}
          >
            {sev || "ALL"}
          </button>
        ))}
      </div>

      <div className="card-elevated rounded-2xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-[#f5efe6] dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
            <tr>
              <th className="p-3">Time</th>
              <th className="p-3">Severity</th>
              <th className="p-3">Action</th>
              <th className="p-3">Actor</th>
              <th className="p-3">Entity / IP</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id} className="border-b border-slate-100 dark:border-slate-800">
                <td className="p-3 whitespace-nowrap text-slate-500">
                  {new Date(l.createdAt).toLocaleString()}
                </td>
                <td className="p-3">
                  <span
                    className={`px-2 py-0.5 rounded-full font-bold ${
                      l.severity === "CRITICAL"
                        ? "bg-rose-100 text-rose-800"
                        : l.severity === "WARNING"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {l.severity}
                  </span>
                </td>
                <td className="p-3 font-mono font-semibold">{l.action}</td>
                <td className="p-3">{l.actor ? `${l.actor.fullName} (${l.actor.email})` : "System/Anon"}</td>
                <td className="p-3 text-slate-500">
                  {l.entityType} {l.entityId ? `#${l.entityId.slice(0, 8)}` : ""} • {l.ipAddress || "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
