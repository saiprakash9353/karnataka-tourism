"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function AdminSetupPage() {
  const { refreshAuth } = useApp();
  const router = useRouter();
  const [initialized, setInitialized] = useState<boolean | null>(null);
  const [dbConnected, setDbConnected] = useState<boolean>(true);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [setupSecret, setSetupSecret] = useState("");
  const [showSecret, setShowSecret] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/admin/setup", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setInitialized(Boolean(d.ownerInitialized));
        setDbConnected(d.dbConnected !== false);
      })
      .catch(() => {
        setInitialized(false);
        setDbConnected(false);
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, phone, password, setupSecret }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Owner initialization failed.");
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

  if (initialized === null) {
    return <div className="max-w-md mx-auto p-12 text-center">Checking initialization status...</div>;
  }

  if (initialized) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-900 text-amber-400 flex items-center justify-center">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold">Initial Setup Permanently Locked</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          The Platform Owner has already been initialized. For security, one-time owner setup cannot be run again.
        </p>
        <Link
          href="/admin/login"
          className="inline-block px-6 py-3 rounded-xl bg-[#111827] text-white font-semibold text-sm"
        >
          Proceed to Owner Login
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="card-elevated rounded-3xl p-6 sm:p-8 space-y-6 border-2 border-amber-500/40">
        <div className="text-center space-y-1">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#111827] text-amber-400 flex items-center justify-center mb-2">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold">First-Time Platform Owner Setup</h1>
          <p className="text-xs text-slate-500">
            Verify the server-side <code>OWNER_SETUP_SECRET</code> to initialize the sole Super Admin account. This endpoint locks permanently after completion.
          </p>
        </div>

        {!dbConnected && (
          <div className="text-xs bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 rounded-xl p-3">
            <strong>Database offline:</strong> Start PostgreSQL in a separate terminal using{" "}
            <code>npm.cmd run db:local</code> before submitting.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Owner Full Name"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Owner Email"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
            />
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Owner Phone"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
            />
          </div>
          <input
            type="password"
            required
            minLength={10}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Strong Owner Password (min 10 chars, 1 uppercase, 1 number)"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
          />
          <div>
            <label className="text-xs font-bold text-amber-700 dark:text-amber-400 block mb-1">
              One-Time Server Setup Secret (from server environment)
            </label>
            <div className="flex gap-2">
              <input
                type={showSecret ? "text" : "password"}
                required
                value={setupSecret}
                onChange={(e) => setSetupSecret(e.target.value)}
                placeholder="Enter OWNER_SETUP_SECRET"
                className="flex-1 rounded-xl border border-amber-400 dark:border-amber-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowSecret((v) => !v)}
                className="px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                {showSecret ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {error && <div className="text-xs text-rose-600 bg-rose-50 p-3 rounded-xl">{error}</div>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#111827] hover:bg-slate-800 text-amber-400 font-bold text-sm cursor-pointer"
          >
            {loading ? "Initializing Platform Owner..." : "Initialize Owner & Lock Setup"}
          </button>
        </form>
      </div>
    </div>
  );
}
