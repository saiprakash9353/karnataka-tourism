"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, User as UserIcon } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { ContributionTierBadge } from "@/components/Badges";
import { MediaUploader } from "@/components/MediaUploadPermissionModal";

interface UploadedMedia {
  id: string;
  originalName: string;
  url: string;
  status: string;
  mediaType: string;
  createdAt: string;
}

export default function ProfilePage() {
  const { user, refreshAuth, loadingAuth } = useApp();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [mediaUploads, setMediaUploads] = useState<UploadedMedia[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const loadProfile = async () => {
    const res = await fetch("/api/user/profile");
    if (res.ok) {
      const data = await res.json();
      setFullName(data.user.fullName || "");
      setPhone(data.user.phone || "");
      setBio(data.user.bio || "");
      setMediaUploads(data.mediaUploads || []);
    }
  };

  useEffect(() => {
    if (user) loadProfile();
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, phone, bio }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(data.message);
      await refreshAuth();
    }
  };

  if (loadingAuth) return <div className="max-w-4xl mx-auto p-8">Loading profile...</div>;
  if (!user) {
    return (
      <div className="max-w-md mx-auto p-12 text-center space-y-3">
        <p>Please sign in to view your profile.</p>
        <Link href="/login" className="text-[#0284c7] underline font-semibold">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="card-elevated rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-2xl bg-[#1b4332] text-white flex items-center justify-center overflow-hidden text-2xl font-bold">
              {user.profilePictureUrl ? (
                <img
                  src={user.profilePictureUrl}
                  alt={user.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <UserIcon className="w-8 h-8" />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold">{user.fullName}</h1>
              <div className="text-xs text-slate-500">
                {user.email} • {user.roleLabel}
              </div>
              <div className="mt-2">
                <ContributionTierBadge score={user.contributionScore} />
              </div>
            </div>
          </div>

          <MediaUploader
            context="PROFILE"
            label="Change Profile Photo"
            onUploaded={() => {
              refreshAuth();
              loadProfile();
            }}
          />
        </div>

        <form onSubmit={handleSave} className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold block mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Phone Number</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold block mb-1">Bio / Travel Interests</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell the community about your eco-travel interests or local roots..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
            />
          </div>

          {msg && (
            <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 p-3 rounded-xl">
              <CheckCircle2 className="w-4 h-4" />
              <span>{msg}</span>
            </div>
          )}

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-semibold text-sm cursor-pointer"
          >
            Save Profile
          </button>
        </form>
      </div>

      {/* Uploaded Media History */}
      <div className="card-elevated rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold">Your Selected Media Uploads ({mediaUploads.length})</h2>
        {mediaUploads.length === 0 ? (
          <p className="text-xs text-slate-500">No files uploaded yet.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {mediaUploads.map((m) => (
              <div
                key={m.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden text-xs"
              >
                {m.mediaType === "IMAGE" ? (
                  <img src={m.url} alt={m.originalName} className="h-24 w-full object-cover" />
                ) : (
                  <div className="h-24 flex items-center justify-center bg-slate-900 text-white">
                    VIDEO
                  </div>
                )}
                <div className="p-2 truncate font-medium">{m.originalName}</div>
                <div className="px-2 pb-2 text-[10px] font-bold text-[#0284c7]">{m.status}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
