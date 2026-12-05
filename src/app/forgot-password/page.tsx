"use client";

import React, { useState } from "react";
import Link from "next/link";
import { KeyRound } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [resetLink, setResetLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMsg(null);
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error);
    else {
      setMsg(data.message);
      setResetLink(data.resetLink || null);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="card-elevated rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-1">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#0284c7] text-white flex items-center justify-center mb-2">
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold">Forgot Password</h1>
          <p className="text-xs text-slate-500">Enter your account email to generate a reset link.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
          />
          {error && <div className="text-xs text-rose-600 bg-rose-50 p-3 rounded-xl">{error}</div>}
          {msg && (
            <div className="text-xs text-emerald-700 bg-emerald-50 p-3 rounded-xl space-y-1">
              <div>{msg}</div>
              {resetLink && (
                <Link href={resetLink} className="underline font-bold block">
                  Proceed to Reset Password →
                </Link>
              )}
            </div>
          )}
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-semibold text-sm cursor-pointer"
          >
            Request Password Reset
          </button>
        </form>
        <Link href="/login" className="text-xs text-center block text-[#0284c7] hover:underline">
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}
