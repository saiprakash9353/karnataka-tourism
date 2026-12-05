"use client";

import React, { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";

interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  status: string;
  uploadLimitMb: number;
  maxUploads: number;
  contributionScore: number;
  createdAt: string;
  role: { id: string; name: string; label: string };
}

interface RoleItem {
  id: string;
  name: string;
  label: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (statusFilter) params.set("status", statusFilter);
    const res = await fetch(`/api/admin/users?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users || []);
      setRoles(data.roles || []);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const act = async (
    userId: string,
    action: string,
    extra: Record<string, unknown> = {}
  ) => {
    setMsg(null);
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, action, ...extra }),
    });
    const data = await res.json();
    setMsg(data.message || data.error);
    load();
  };

  return (
    <AdminShell
      title="User Management & Account Control"
      subtitle="Search, filter, activate, suspend, block, restore, reassign roles, and configure upload limits."
    >
      <div className="space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          className="flex flex-wrap gap-3"
        >
          <div className="flex-1 min-w-[200px] flex items-center gap-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name, email, or phone..."
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
          >
            <option value="">All Active & Restricted</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="BLOCKED">Blocked</option>
            <option value="DELETED">Deleted (Retention)</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#1b4332] text-white text-sm font-semibold cursor-pointer"
          >
            Search
          </button>
        </form>

        {msg && (
          <div className="text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 p-3 rounded-xl">
            {msg}
          </div>
        )}

        <div className="space-y-3">
          {users.map((u) => (
            <div
              key={u.id}
              className="card-elevated rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-sm">{u.fullName}</span>
                  <span className="px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-200 font-semibold">
                    {u.role.label}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-bold ${
                      u.status === "ACTIVE"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {u.status}
                  </span>
                </div>
                <div className="text-slate-500">
                  {u.email} • {u.phone} • Upload Limit: {u.uploadLimitMb}MB / {u.maxUploads} files
                </div>
              </div>

              {u.role.name !== "SUPER_ADMIN" && (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={u.role.name}
                    onChange={(e) => act(u.id, "CHANGE_ROLE", { roleName: e.target.value })}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1"
                  >
                    {roles
                      .filter((r) => r.name !== "SUPER_ADMIN")
                      .map((r) => (
                        <option key={r.id} value={r.name}>
                          {r.label}
                        </option>
                      ))}
                  </select>

                  {u.status !== "ACTIVE" ? (
                    <button
                      type="button"
                      onClick={() => act(u.id, "RESTORE")}
                      className="px-2.5 py-1 rounded-lg bg-[#2d6a4f] text-white font-semibold cursor-pointer"
                    >
                      Activate / Restore
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => act(u.id, "SUSPEND", { reason: "Suspended by Owner" })}
                      className="px-2.5 py-1 rounded-lg bg-amber-500 text-white font-semibold cursor-pointer"
                    >
                      Suspend
                    </button>
                  )}

                  {u.status !== "BLOCKED" && (
                    <button
                      type="button"
                      onClick={() => act(u.id, "BLOCK")}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
                    >
                      Block
                    </button>
                  )}

                  {u.status !== "DELETED" && (
                    <button
                      type="button"
                      onClick={() => act(u.id, "SOFT_DELETE")}
                      className="px-2.5 py-1 rounded-lg border border-rose-300 text-rose-600 font-semibold cursor-pointer"
                    >
                      Delete
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
