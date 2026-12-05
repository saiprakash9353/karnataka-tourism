"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, FileCheck2 } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { MediaUploader } from "@/components/MediaUploadPermissionModal";

export default function BusinessProfilePage() {
  const { user, loadingAuth, hasPerm } = useApp();
  const [form, setForm] = useState({
    name: "",
    category: "HOMESTAY",
    description: "",
    locationName: "",
    address: "",
    phone: "",
    email: "",
    openingHours: "08:00 AM - 09:00 PM",
    coverImageUrl: "",
    documentTitle: "Local Panchayat / Tourism Registration License",
    documentUrl: "",
  });
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [myBusinesses, setMyBusinesses] = useState<
    { id: string; name: string; status: string; documents: { id: string; title: string; status: string }[] }[]
  >([]);

  const load = async () => {
    const res = await fetch("/api/businesses?mine=true");
    if (res.ok) {
      const data = await res.json();
      setMyBusinesses(data.businesses || []);
    }
  };

  useEffect(() => {
    if (user && hasPerm("manage_businesses")) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    const res = await fetch("/api/businesses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) setErr(data.error);
    else {
      setMsg(data.message);
      setForm({ ...form, name: "", description: "", address: "", documentUrl: "" });
      load();
    }
  };

  if (loadingAuth) return <div className="max-w-5xl mx-auto p-8">Loading...</div>;
  if (!user || !hasPerm("manage_businesses")) {
    return (
      <div className="max-w-md mx-auto p-12 text-center">
        Business Owner permission required. <Link href="/login" className="underline text-[#0284c7]">Sign In</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1b4332] dark:text-emerald-300">
          Register Business & Submit Verification Documents
        </h1>
        <Link href="/business/dashboard" className="text-xs font-semibold text-[#0284c7] hover:underline">
          ← Back to Dashboard
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="card-elevated rounded-2xl p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Business Name"
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm"
          />
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm"
          >
            <option value="HOMESTAY">Homestay</option>
            <option value="RESTAURANT">Local Restaurant / Kitchen</option>
            <option value="MARKETPLACE">Local Marketplace / Crafts</option>
            <option value="LOCAL_SHOP">Local Shop</option>
            <option value="ARTISAN">Artisan Studio</option>
            <option value="ECO_LODGE">Eco-Lodge</option>
          </select>
        </div>

        <textarea
          required
          rows={3}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Describe your hospitality, local sourcing, or authentic products..."
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            required
            value={form.locationName}
            onChange={(e) => setForm({ ...form, locationName: e.target.value })}
            placeholder="Town / District (e.g. Madikeri, Kodagu)"
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm"
          />
          <input
            type="text"
            required
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Full Street Address"
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            type="text"
            required
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="Business Phone"
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm"
          />
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="Business Email (optional)"
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm"
          />
          <input
            type="text"
            value={form.openingHours}
            onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
            placeholder="Opening Hours"
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#f5efe6] dark:bg-slate-800/70 p-4 rounded-xl">
          <div className="space-y-2">
            <div className="text-xs font-bold">Business Cover Image</div>
            <MediaUploader
              context="BUSINESS"
              label="Upload Business Image"
              onUploaded={(url) => setForm((p) => ({ ...p, coverImageUrl: url }))}
            />
            {form.coverImageUrl && <div className="text-[11px] text-emerald-700">Uploaded: {form.coverImageUrl}</div>}
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4 text-[#0284c7]" />
              <span>Verification Document (PDF or Photo)</span>
            </div>
            <input
              type="text"
              value={form.documentTitle}
              onChange={(e) => setForm({ ...form, documentTitle: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
            />
            <MediaUploader
              context="BUSINESS"
              accept="application/pdf,image/jpeg,image/png,image/webp"
              label="Upload Verification Document"
              onUploaded={(url) => setForm((p) => ({ ...p, documentUrl: url }))}
            />
            {form.documentUrl && <div className="text-[11px] text-emerald-700">Attached: {form.documentUrl}</div>}
          </div>
        </div>

        {err && <div className="text-xs text-rose-600 bg-rose-50 p-3 rounded-xl">{err}</div>}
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
          Submit Business Registration
        </button>
      </form>

      {/* Verification Status */}
      <div className="card-elevated rounded-2xl p-6 space-y-3">
        <h2 className="font-bold text-lg">Submitted Verification Documents</h2>
        {myBusinesses.map((b) => (
          <div key={b.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 text-xs space-y-1">
            <div className="font-bold text-sm">
              {b.name} — <span className="text-[#0284c7]">{b.status}</span>
            </div>
            {b.documents.length === 0 ? (
              <div className="text-slate-500">No verification documents uploaded yet.</div>
            ) : (
              b.documents.map((doc) => (
                <div key={doc.id} className="text-slate-600 dark:text-slate-300">
                  • {doc.title} ({doc.status})
                </div>
              ))
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
