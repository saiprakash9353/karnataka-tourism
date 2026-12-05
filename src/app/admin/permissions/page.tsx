"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";

interface Perm {
  id: string;
  key: string;
  label: string;
}

interface SimpleUser {
  id: string;
  fullName: string;
  email: string;
  role: { name: string; label: string };
}

interface OverrideItem {
  id: string;
  effect: "GRANT" | "DENY";
  reason: string | null;
  user: { id: string; fullName: string; email: string };
  permission: { id: string; key: string; label: string };
}

export default function AdminPermissionsPage() {
  const [users, setUsers] = useState<SimpleUser[]>([]);
  const [permissions, setPermissions] = useState<Perm[]>([]);
  const [overrides, setOverrides] = useState<OverrideItem[]>([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedPermId, setSelectedPermId] = useState("");
  const [effect, setEffect] = useState<"GRANT" | "DENY" | "CLEAR">("DENY");
  const [reason, setReason] = useState("");
  const [uploadLimitMb, setUploadLimitMb] = useState(10);
  const [maxUploads, setMaxUploads] = useState(25);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/permissions");
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users || []);
      setPermissions(data.permissions || []);
      setOverrides(data.overrides || []);
      if (!selectedUserId && data.users?.[0]) setSelectedUserId(data.users[0].id);
      if (!selectedPermId && data.permissions?.[0]) setSelectedPermId(data.permissions[0].id);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/admin/permissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: selectedUserId,
        permissionId: selectedPermId,
        effect,
        reason,
      }),
    });
    const data = await res.json();
    setMsg(data.message || data.error);
    load();
  };

  const applyUploadLimits = async () => {
    if (!selectedUserId) return;
    setMsg(null);
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: selectedUserId,
        action: "UPDATE_LIMITS",
        uploadLimitMb,
        maxUploads,
      }),
    });
    const data = await res.json();
    setMsg(data.message || data.error);
  };

  return (
    <AdminShell
      title="Individual User Permissions & Upload Limits"
      subtitle="Grant or deny specific capabilities for individual users and enforce custom upload quotas."
    >
      <div className="space-y-6">
        <form onSubmit={applyOverride} className="card-elevated rounded-2xl p-6 space-y-4">
          <h2 className="font-bold text-base">Assign Per-User Permission Override</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName} ({u.role.label})
                </option>
              ))}
            </select>

            <select
              value={selectedPermId}
              onChange={(e) => setSelectedPermId(e.target.value)}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm"
            >
              {permissions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} ({p.key})
                </option>
              ))}
            </select>

            <select
              value={effect}
              onChange={(e) => setEffect(e.target.value as "GRANT" | "DENY" | "CLEAR")}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm font-bold"
            >
              <option value="GRANT">GRANT (Allow)</option>
              <option value="DENY">DENY (Restrict)</option>
              <option value="CLEAR">CLEAR (Reset to Role Default)</option>
            </select>
          </div>

          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason / audit note (optional)"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
          />

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#1b4332] text-white text-xs sm:text-sm font-semibold cursor-pointer"
            >
              Save Permission Override
            </button>
          </div>
        </form>

        {/* Per-User Upload Limits */}
        <div className="card-elevated rounded-2xl p-6 space-y-3">
          <h2 className="font-bold text-base">Set User Upload Quota & File Size Limit</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="text-xs font-semibold block mb-1">Max File Size (MB)</label>
              <input
                type="number"
                min={1}
                max={100}
                value={uploadLimitMb}
                onChange={(e) => setUploadLimitMb(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Max Total Uploads</label>
              <input
                type="number"
                min={0}
                max={1000}
                value={maxUploads}
                onChange={(e) => setMaxUploads(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={applyUploadLimits}
              className="px-5 py-2.5 rounded-xl bg-[#0284c7] text-white text-xs sm:text-sm font-semibold cursor-pointer"
            >
              Update Selected User Quota
            </button>
          </div>
        </div>

        {msg && (
          <div className="text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 p-3 rounded-xl">
            {msg}
          </div>
        )}

        <div className="card-elevated rounded-2xl p-6 space-y-3">
          <h2 className="font-bold text-base">Active Per-User Overrides ({overrides.length})</h2>
          {overrides.length === 0 ? (
            <p className="text-xs text-slate-500">No individual overrides active.</p>
          ) : (
            <div className="space-y-2">
              {overrides.map((ov) => (
                <div
                  key={ov.id}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs border-b border-slate-100 dark:border-slate-800 pb-2"
                >
                  <div>
                    <strong>{ov.user.fullName}</strong> ({ov.user.email}) —{" "}
                    <code className="font-mono">{ov.permission.key}</code>
                    {ov.reason && <span className="text-slate-500 ml-2">({ov.reason})</span>}
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold ${
                      ov.effect === "GRANT"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {ov.effect}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
