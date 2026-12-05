"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";

interface SettingsPayload {
  platformName: string;
  allowRegistration: boolean;
  requireEmailVerification: boolean;
  allowImageUploads: boolean;
  allowVideoUploads: boolean;
  allowReviewPublishing: boolean;
  allowDestinationSubmissions: boolean;
  allowBusinessRegistrations: boolean;
  allowEventPublishing: boolean;
  maxImageSizeMb: number;
  maxVideoSizeMb: number;
  defaultUserMaxUploads: number;
  moderationMode: "PRE_APPROVE" | "AUTO_PUBLISH";
  announcementBanner: string | null;
}

export default function AdminSettingsPage() {
  const [form, setForm] = useState<SettingsPayload | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.settings && setForm(d.settings));
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setMsg(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        platformName: form.platformName,
        allowRegistration: form.allowRegistration,
        requireEmailVerification: form.requireEmailVerification,
        allowImageUploads: form.allowImageUploads,
        allowVideoUploads: form.allowVideoUploads,
        allowReviewPublishing: form.allowReviewPublishing,
        allowDestinationSubmissions: form.allowDestinationSubmissions,
        allowBusinessRegistrations: form.allowBusinessRegistrations,
        allowEventPublishing: form.allowEventPublishing,
        maxImageSizeMb: Number(form.maxImageSizeMb),
        maxVideoSizeMb: Number(form.maxVideoSizeMb),
        defaultUserMaxUploads: Number(form.defaultUserMaxUploads),
        moderationMode: form.moderationMode,
        announcementBanner: form.announcementBanner || null,
      }),
    });
    const data = await res.json();
    setMsg(data.message || data.error);
  };

  return (
    <AdminShell
      title="Global Platform Settings & Module Controls"
      subtitle="Enable or disable entire modules, configure upload size limits, registration rules, and moderation workflows."
    >
      {!form ? (
        <div className="p-8 text-sm text-slate-500">Loading settings...</div>
      ) : (
        <form onSubmit={save} className="card-elevated rounded-2xl p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold block mb-1">Platform Name</label>
              <input
                type="text"
                value={form.platformName}
                onChange={(e) => setForm({ ...form, platformName: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Moderation Mode</label>
              <select
                value={form.moderationMode}
                onChange={(e) =>
                  setForm({
                    ...form,
                    moderationMode: e.target.value as "PRE_APPROVE" | "AUTO_PUBLISH",
                  })
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              >
                <option value="PRE_APPROVE">Pre-Approve (Require Admin Moderation)</option>
                <option value="AUTO_PUBLISH">Auto-Publish (Post-Moderation)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold block mb-1">Global Announcement Banner</label>
            <input
              type="text"
              value={form.announcementBanner || ""}
              onChange={(e) => setForm({ ...form, announcementBanner: e.target.value })}
              placeholder="Leave blank to hide banner"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
            {[
              ["allowRegistration", "Allow Public User Registration"],
              ["requireEmailVerification", "Require Email Verification on Signup"],
              ["allowImageUploads", "Enable Image Uploads Platform-Wide"],
              ["allowVideoUploads", "Enable Video Uploads Platform-Wide"],
              ["allowReviewPublishing", "Enable Review Publishing"],
              ["allowDestinationSubmissions", "Enable Destination Submissions"],
              ["allowBusinessRegistrations", "Enable Business Registrations"],
              ["allowEventPublishing", "Enable Event Publishing"],
            ].map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between p-3 rounded-xl bg-[#f5efe6] dark:bg-slate-800/70 cursor-pointer"
              >
                <span className="font-medium">{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(form[key as keyof SettingsPayload])}
                  onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                  className="w-4 h-4 accent-[#1b4332]"
                />
              </label>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-semibold block mb-1">Max Image Size (MB)</label>
              <input
                type="number"
                min={1}
                max={25}
                value={form.maxImageSizeMb}
                onChange={(e) => setForm({ ...form, maxImageSizeMb: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Max Video Size (MB)</label>
              <input
                type="number"
                min={5}
                max={150}
                value={form.maxVideoSizeMb}
                onChange={(e) => setForm({ ...form, maxVideoSizeMb: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Default User Max Uploads</label>
              <input
                type="number"
                min={1}
                max={500}
                value={form.defaultUserMaxUploads}
                onChange={(e) =>
                  setForm({ ...form, defaultUserMaxUploads: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {msg && (
            <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 p-3 rounded-xl">
              <CheckCircle2 className="w-4 h-4" />
              <span>{msg}</span>
            </div>
          )}

          <button
            type="submit"
            className="px-6 py-3 rounded-xl bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-semibold text-sm cursor-pointer"
          >
            Save & Enforce Global Settings
          </button>
        </form>
      )}
    </AdminShell>
  );
}
