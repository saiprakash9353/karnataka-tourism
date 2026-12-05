"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn, ShieldCheck } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function LoginPage() {
  const { refreshAuth } = useApp();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
      } else {
        await refreshAuth();
        router.push(data.redirectTo || "/dashboard");
        router.refresh();
      }
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="card-elevated rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-1">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#1b4332] text-white flex items-center justify-center mb-2">
            <LogIn className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#1b4332] dark:text-emerald-300">
            Welcome Back
          </h1>
          <p className="text-xs text-slate-500">
            Sign in as Tourist, Community Member, Business Owner, or Guide.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold block mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#2d6a4f]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold">Password</label>
              <Link href="/forgot-password" className="text-xs text-[#0284c7] hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#2d6a4f]"
            />
          </div>

          {error && (
            <div className="text-xs text-rose-600 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl p-3">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#1b4332] hover:bg-[#2d6a4f] disabled:opacity-60 text-white font-semibold text-sm cursor-pointer transition-colors"
          >
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        {/* Quick Demo Community Accounts (non-admin only) */}
        <div className="bg-[#f5efe6] dark:bg-slate-800/80 rounded-2xl p-3.5 space-y-2 text-xs">
          <div className="font-bold text-[#1b4332] dark:text-emerald-300">
            Sample Demo Accounts (Click to Autofill):
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { label: "Tourist", email: "aarav@example.com", pass: "Tourist@123" },
              { label: "Community", email: "kavya@example.com", pass: "Community@123" },
              { label: "Business", email: "ramesh@example.com", pass: "Business@123" },
              { label: "Guide", email: "meera@example.com", pass: "Guide@123" },
            ].map((acc) => (
              <button
                key={acc.label}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.pass);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-[#2d6a4f] text-left font-medium cursor-pointer"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200 dark:border-slate-800">
          <Link href="/signup" className="text-[#0284c7] font-semibold hover:underline">
            Create New Account
          </Link>
          <Link
            href="/admin/login"
            className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-semibold hover:underline"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Owner Login</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
