"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";

interface Perm {
  id: string;
  key: string;
  label: string;
  category: string;
}

interface RoleWithPerms {
  id: string;
  name: string;
  label: string;
  _count: { users: number };
  rolePermissions: { permissionId: string; allowed: boolean }[];
}

export default function AdminRolesPage() {
  const [roles, setRoles] = useState<RoleWithPerms[]>([]);
  const [permissions, setPermissions] = useState<Perm[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/roles");
    if (res.ok) {
      const data = await res.json();
      setRoles(data.roles || []);
      setPermissions(data.permissions || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggle = async (roleId: string, permissionId: string, allowed: boolean) => {
    setMsg(null);
    const res = await fetch("/api/admin/roles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roleId, permissionId, allowed }),
    });
    const data = await res.json();
    setMsg(data.message || data.error);
    load();
  };

  return (
    <AdminShell
      title="Role-Based Permission Matrix"
      subtitle="Assign or revoke default capabilities for entire platform roles. Changes enforce immediately on backend APIs."
    >
      {msg && (
        <div className="text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 p-3 rounded-xl">
          {msg}
        </div>
      )}

      <div className="card-elevated rounded-2xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-[#f5efe6] dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
            <tr>
              <th className="p-3 font-bold">Permission</th>
              {roles.map((r) => (
                <th key={r.id} className="p-3 font-bold text-center">
                  <div>{r.label}</div>
                  <div className="text-[10px] font-normal text-slate-500">
                    ({r._count.users} users)
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {permissions.map((p) => (
              <tr key={p.id} className="border-b border-slate-100 dark:border-slate-800">
                <td className="p-3">
                  <div className="font-semibold">{p.label}</div>
                  <div className="text-[10px] text-slate-400 font-mono">{p.key}</div>
                </td>
                {roles.map((r) => {
                  const rp = r.rolePermissions.find((x) => x.permissionId === p.id);
                  const allowed = Boolean(rp?.allowed);
                  const isOwner = r.name === "SUPER_ADMIN";
                  return (
                    <td key={r.id} className="p-3 text-center">
                      <input
                        type="checkbox"
                        checked={isOwner ? true : allowed}
                        disabled={isOwner}
                        onChange={(e) => toggle(r.id, p.id, e.target.checked)}
                        className="w-4 h-4 accent-[#1b4332] cursor-pointer"
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
