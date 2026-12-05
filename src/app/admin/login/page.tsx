"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, ShieldCheck } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function AdminLoginPage() {
  const { refreshAuth } = useApp();
  const router = useRouter();
  const [ownerInitialized, setOwnerInitialized] = useState<boolean | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Recovery modal
  const [showRecover, setShowRecover] = useState(false);
  const [recEmail, setRecEmail] = useState("");
  const [recSecret, setRecSecret] = useState("");
  const [recNewPass, setRecNewPass] = useState("");
  const [recMsg, setRecMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/setup", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setOwnerInitialized(Boolean(d.ownerInitialized)))
      .catch(() => setOwnerInitialized(true));
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Administrator authentication failed.");
      } else {
        await refreshAuth();
        router.push("/admin/dashboard");
        router.refresh();
      }
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  };

  const handleRecover = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecMsg(null);
    const res = await fetch("/api/admin/recover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: recEmail,
        recoverySecret: recSecret,
        newPassword: recNewPass,
      }),
    });
    const data = await res.json();
    setRecMsg(data.message || data.error);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-3xl bg-[#111827] text-white p-6 sm:p-8 shadow-2xl border border-slate-700 space-y-6">
        <div className="text-center space-y-1">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center mb-2">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold">Owner Control Centre Login</h1>
          <p className="text-xs text-slate-400">
            Protected administrative portal. Unauthorized access attempts are logged.
          </p>
        </div>

        {ownerInitialized === false && (
          <div className="bg-amber-500/15 border border-amber-400/50 rounded-2xl p-4 text-xs space-y-2">
            <div className="font-bold text-amber-300">Platform Owner Not Initialized Yet</div>
            <p className="text-slate-300">
              Complete the protected one-time Owner Setup using your server secret before signing in.
            </p>
            <Link
              href="/admin/setup"
              className="inline-block px-4 py-2 rounded-lg bg-amber-400 text-slate-950 font-bold"
            >
              Run One-Time Owner Setup →
            </Link>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Owner Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@nammagram.local"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter owner password"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          {error && (
            <div className="text-xs text-rose-300 bg-rose-950/60 border border-rose-800 rounded-xl p-3">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm cursor-pointer transition-colors"
          >
            {loading ? "Authenticating..." : "Sign In to Owner Console"}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={() => setShowRecover(true)}
            className="inline-flex items-center gap-1 text-amber-400 hover:underline cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Protected Owner Recovery</span>
          </button>
          <Link href="/login" className="hover:text-white">
            Standard Login →
          </Link>
        </div>
      </div>

      {showRecover && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleRecover}
            className="bg-slate-900 text-white border border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-bold text-lg text-amber-400">Protected Owner Recovery</h3>
            <input
              type="email"
              required
              value={recEmail}
              onChange={(e) => setRecEmail(e.target.value)}
              placeholder="Owner Email"
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
            />
            <input
              type="password"
              required
              value={recSecret}
              onChange={(e) => setRecSecret(e.target.value)}
              placeholder="Server OWNER_RECOVERY_SECRET"
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
            />
            <input
              type="password"
              required
              minLength={10}
              value={recNewPass}
              onChange={(e) => setRecNewPass(e.target.value)}
              placeholder="New Owner Password (min 10 chars)"
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
            />
            {recMsg && <div className="text-xs text-amber-300">{recMsg}</div>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowRecover(false)}
                className="px-4 py-2 rounded-xl border border-slate-700 text-sm"
              >
                Close
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-bold text-sm"
              >
                Recover Owner
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
