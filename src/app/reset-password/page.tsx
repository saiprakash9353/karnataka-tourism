"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Lock } from "lucide-react";

function ResetPasswordInner() {
  const searchParams = useSearchParams();
  const [token, setToken] = useState(searchParams.get("token") || "");
  const [newPassword, setNewPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMsg(null);
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error);
    else setMsg(data.message);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="card-elevated rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-1">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#1b4332] text-white flex items-center justify-center mb-2">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold">Set New Password</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Reset token"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New strong password (min 8 chars, 1 uppercase, 1 number)"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
          />
          {error && <div className="text-xs text-rose-600 bg-rose-50 p-3 rounded-xl">{error}</div>}
          {msg && (
            <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 p-3 rounded-xl">
              <CheckCircle2 className="w-4 h-4" />
              <span>{msg}</span>
            </div>
          )}
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#1b4332] text-white font-semibold text-sm cursor-pointer"
          >
            Reset Password
          </button>
        </form>
        <Link href="/login" className="text-xs text-center block text-[#0284c7] hover:underline">
          Go to Sign In
        </Link>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Loading...</div>}>
      <ResetPasswordInner />
    </Suspense>
  );
}
