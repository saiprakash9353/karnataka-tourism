"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Lock, ShieldCheck, Upload, X } from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface MediaUploaderProps {
  context: "PROFILE" | "DESTINATION" | "BUSINESS" | "COMMUNITY" | "EVENT";
  entityId?: string;
  accept?: string;
  label?: string;
  onUploaded: (url: string, mediaId: string) => void;
}

export function MediaUploader({
  context,
  entityId,
  accept = "image/jpeg,image/png,image/webp",
  label = "Upload Selected Photo",
  onUploaded,
}: MediaUploaderProps) {
  const { user, refreshAuth } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleRequestClick = () => {
    setError(null);
    setSuccess(null);
    if (!user) {
      setError("Please sign in to upload media.");
      return;
    }
    if (user.mediaConsent === "DENIED") {
      setError(
        "Media upload permission is currently revoked. Re-enable permission in Settings to choose files."
      );
      return;
    }
    if (user.mediaConsent === "ALLOWED") {
      fileInputRef.current?.click();
      return;
    }
    setShowConsentModal(true);
  };

  const handleGrantConsent = async (remember: boolean) => {
    setShowConsentModal(false);
    if (remember) {
      await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mediaConsent: "ALLOWED" }),
      });
      await refreshAuth();
    }
    fileInputRef.current?.click();
  };

  const handleDenyConsent = async () => {
    setShowConsentModal(false);
    await fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mediaConsent: "DENIED" }),
    });
    await refreshAuth();
    setError("Upload permission denied. No device files were accessed.");
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploading(true);
    setError(null);
    setSuccess(null);

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("context", context);
      fd.append("consentGranted", "true");
      if (entityId) fd.append("entityId", entityId);

      const res = await fetch("/api/media/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed.");
      } else {
        setSuccess(data.message || "Uploaded securely!");
        onUploaded(data.url, data.media.id);
      }
    } catch {
      setError("Network error while uploading file.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        className="hidden"
      />

      <button
        type="button"
        onClick={handleRequestClick}
        disabled={uploading}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2d6a4f] hover:bg-[#1b4332] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer shadow-sm"
      >
        <Upload className="w-4 h-4" />
        <span>{uploading ? "Validating & Uploading..." : label}</span>
      </button>

      {error && (
        <div className="flex items-start gap-2 text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg p-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <span>{error}</span>
            {user?.mediaConsent === "DENIED" && (
              <Link href="/settings" className="ml-2 underline font-semibold">
                Manage Permissions
              </Link>
            )}
          </div>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-lg p-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {showConsentModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-emerald-900/20 dark:border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-fade-in">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 text-[#1b4332] dark:text-emerald-300">
                <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-900/50">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-base">Device File Access Permission</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Explicit Consent Required</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowConsentModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-sm text-slate-600 dark:text-slate-300 space-y-2 bg-[#f5efe6] dark:bg-slate-800/70 p-3.5 rounded-xl">
              <p>
                You are choosing to upload a specific file from your device for{" "}
                <strong className="text-[#1b4332] dark:text-emerald-300">{context}</strong>.
              </p>
              <ul className="text-xs space-y-1 text-slate-600 dark:text-slate-400 list-disc pl-4">
                <li>We never scan or access your private device gallery automatically.</li>
                <li>Only the exact file you manually pick will be uploaded.</li>
                <li>You can revoke this permission anytime in Settings.</li>
              </ul>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleGrantConsent(false)}
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#1b4332] hover:bg-[#2d6a4f] text-white text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Allow Once
              </button>
              <button
                type="button"
                onClick={() => handleGrantConsent(true)}
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#0284c7] hover:bg-sky-700 text-white text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Always Allow Selected
              </button>
              <button
                type="button"
                onClick={handleDenyConsent}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-600 text-xs sm:text-sm font-semibold cursor-pointer inline-flex items-center justify-center gap-1"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Deny</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
