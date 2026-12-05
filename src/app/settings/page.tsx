"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Globe, Lock, Moon, ShieldCheck, Sun } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { LANGUAGE_LABELS, SupportedLang } from "@/lib/i18n";

export default function SettingsPage() {
  const { user, theme, toggleTheme, lang, setLang, refreshAuth, loadingAuth } = useApp();
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const updateConsent = async (mediaConsent: "ASK" | "ALLOWED" | "DENIED") => {
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mediaConsent }),
    });
    if (res.ok) {
      await refreshAuth();
      setMsg(`Media permission preference updated to "${mediaConsent}".`);
    }
    setSaving(false);
  };

  if (loadingAuth) return <div className="max-w-4xl mx-auto p-8">Loading settings...</div>;
  if (!user) {
    return (
      <div className="max-w-md mx-auto p-12 text-center space-y-3">
        <p>Sign in to manage your preferences and device permissions.</p>
        <Link href="/login" className="text-[#0284c7] underline font-semibold">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <h1 className="text-3xl font-bold text-[#1b4332] dark:text-emerald-300">
        Account Settings & Permissions
      </h1>

      {/* Theme & Language */}
      <div className="card-elevated rounded-2xl p-6 space-y-5">
        <h2 className="text-lg font-bold">Appearance & Local Language</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-center justify-between p-4 rounded-xl bg-[#f5efe6] dark:bg-slate-800/80">
            <div className="text-sm font-semibold">Color Theme ({theme})</div>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
            >
              {theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              <span>Switch to {theme === "dark" ? "Light" : "Dark"}</span>
            </button>
          </div>

          <div className="flex items-center justify-between p-4 rounded-xl bg-[#f5efe6] dark:bg-slate-800/80">
            <div className="flex items-center gap-1.5 text-sm font-semibold">
              <Globe className="w-4 h-4 text-[#0284c7]" />
              <span>Language</span>
            </div>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as SupportedLang)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold"
            >
              {(Object.keys(LANGUAGE_LABELS) as SupportedLang[]).map((k) => (
                <option key={k} value={k}>
                  {LANGUAGE_LABELS[k]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Explicit Device Media Permission Rules */}
      <div className="card-elevated rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 font-bold text-lg text-[#1b4332] dark:text-emerald-300">
          <Lock className="w-5 h-5 text-[#0284c7]" />
          <span>Device Media Upload Permission</span>
        </div>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          NammaGram never accesses your device gallery or camera automatically. Control whether the upload picker prompts you each time, remembers your choice, or is completely revoked.
        </p>

        <div className="flex flex-wrap gap-2">
          {(["ASK", "ALLOWED", "DENIED"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              disabled={saving}
              onClick={() => updateConsent(mode)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer transition-colors ${
                user.mediaConsent === mode
                  ? mode === "DENIED"
                    ? "bg-rose-600 text-white border-rose-600"
                    : "bg-[#1b4332] text-white border-[#1b4332]"
                  : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700"
              }`}
            >
              {mode === "ASK"
                ? "Ask Every Time"
                : mode === "ALLOWED"
                ? "Allow Selected File Uploads"
                : "Revoke / Deny All Uploads"}
            </button>
          ))}
        </div>

        {msg && (
          <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 p-3 rounded-xl">
            <CheckCircle2 className="w-4 h-4" />
            <span>{msg}</span>
          </div>
        )}
      </div>

      {/* Server-Enforced Effective Permissions */}
      <div className="card-elevated rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-lg">
            <ShieldCheck className="w-5 h-5 text-[#2d6a4f]" />
            <span>Your Server-Enforced Permissions ({user.roleLabel})</span>
          </div>
          <span className="text-xs text-slate-500">
            Upload Limit: {user.uploadLimitMb}MB • Max Files: {user.maxUploads}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {user.permissions.map((p) => (
            <span
              key={p}
              className="text-xs px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-[#1b4332] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-mono"
            >
              {p}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
